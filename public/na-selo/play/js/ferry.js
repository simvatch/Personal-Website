// ferry.js — the river ferry. Once the water is back, four launches work the
// river between six landings, turning round at each end. The jetties stood there
// all along, weathered, from when the river last ran — so the service needs no
// building, only water.
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

const FERRY = { speed: 16, dock: 7, boats: [], stops: [], length: 0 };
let ferry = null;            // the launch you are aboard, or null

// Cumulative distance to each corner of the course, so a landing can be named by
// the bend it sits on and every boat can be driven by one number.
const riverRun = [0];
for (let i = 1; i < RIVER.path.length; i++)
  riverRun.push(riverRun[i - 1] + Math.hypot(RIVER.path[i][0] - RIVER.path[i - 1][0],
                                             RIVER.path[i][1] - RIVER.path[i - 1][1]));
FERRY.length = riverRun[riverRun.length - 1];

// Where a boat is, and which way it points, `d` metres down the river.
function riverAt(d) {
  d = Math.max(0, Math.min(FERRY.length, d));
  let i = 0;
  while (i < riverRun.length - 2 && riverRun[i + 1] < d) i++;
  const [ax, az] = RIVER.path[i], [bx, bz] = RIVER.path[i + 1];
  const len = riverRun[i + 1] - riverRun[i] || 1;
  const t = (d - riverRun[i]) / len;
  return { x: ax + (bx - ax) * t, z: az + (bz - az) * t,
           dx: (bx - ax) / len, dz: (bz - az) / len };
}

// Six landings, spread the length of the valley, each on a straight reach: on a
// bend the launches would cut the corner through the jetty. `vertex` is the corner of the
// course each stands on, `side` which bank it is built out from, and `reach` how
// far out — the crossing needs more, to clear the footbridge ramp.
const FERRY_STOPS = [
  { vertex: 0,  name: 'Spring Landing', side: 1,  reach: 5.3, off: 17 },   // room for a launch to turn clear of the road bridge
  { vertex: 3,  name: 'North Meadow',   side: 1,  reach: 5.3, off: 8 },
  { vertex: 5,  name: 'Top Bend',       side: 1,  reach: 5.3, off: 8 },
  { vertex: 7,  name: 'Park North',     side: 1,  reach: 5.3, off: 8 },
  { vertex: 8,  name: 'The Crossing',   side: 1,  reach: 5.3, off: -13 },   // short of the bridge
  { vertex: 11, name: 'Lake Quay',      side: -1, reach: 6.1 },   // east shore, not the water
];
for (const st of FERRY_STOPS) {
  st.d = riverRun[st.vertex] + (st.off || 0);
  const p = riverAt(Math.min(st.d, FERRY.length - 0.01));
  // out to one side, square to the current, so the jetty stands on the bank
  st.jx = p.x + p.dz * st.reach * st.side;
  st.jz = p.z - p.dx * st.reach * st.side;
  FERRY.stops.push(st);

  // the jetty itself is drawn in bridges.js
  addPlatform(st.jx, st.jz, 1.5, 1.7, 0.4);
  // the two side rails are solid; the ends stay open so you can walk aboard
  for (const px of [-1.45, 1.45])
    addObstacle(st.jx + p.dz * px, st.jz - p.dx * px, 0.55, 0.55, 0.4, 1.5);
}

// ---------- the launches: a curved wooden hull under a glazed cabin ----------
// All four wear the same kingfisher blue and orange; each has its own name.
const FERRY_NAMES = ['Kingfisher', 'Dragonfly', 'Otter', 'Heron'];
const FERRY_BLUE = 0x1d6f9c, FERRY_ORANGE = 0xf08a3c;
// A boat is built from a good many small parts, then welded into four meshes:
// everything painted, the glass, the name boards, and what glows after dark.
// Front toward +z, in metres. It must clear the footbridge: at most 3.3 high, and
// 1.25 either side of the middle. The middle of the deck is left open, because
// that is where a passenger stands.
const makeFerryMesh = (() => {
  const PI = Math.PI, { min, max, pow } = Math;
  const CREAM = 0xf6efdd, WOOD = 0x9a5a2b, BRASS = 0xd9a63c, ROPE = 0xd8c49a, RED = 0xd8412f;
  const DECK = 0.54, STERN = -2.95, LEN = 6.4, BEAM = 1.13;

  const solidM = new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 45, specular: 0x2c2a26 });
  // the village's shadow map is coarse: look a little way off the surface for it,
  // or the hull comes out striped with its own shadow (as in cars.js)
  solidM.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <shadowmap_vertex>', THREE.ShaderChunk.shadowmap_vertex
      .replace('directionalLightShadows[ i ].shadowNormalBias', '0.16'));
  };
  const glassM = new THREE.MeshPhongMaterial({ color: 0xbfe4f2, transparent: true, opacity: 0.16, side: THREE.DoubleSide,
    shininess: 120, specular: 0xffffff, depthWrite: false });

  // A point on the hull: u from stern to bow, t from the keel up to the gunwale
  const at = (u, t) => {
    const v = max(0, (u - 0.5) / 0.5), w = max(0, (0.3 - u) / 0.3);
    const b = BEAM * pow(max(0, 1 - pow(v, 2.4)), 0.75) * (1 - 0.16 * w * w);
    const top = 1.02 + 0.5 * v * v + 0.12 * w * w, keel = -0.25 + 0.35 * v * v * v;
    return [b * (1 - pow(1 - t, 3.4)), keel + (top - keel) * t, STERN + LEN * u - 0.7 * v * v * (1 - t)];
  };
  const tAt = (u, y) => { const a = at(u, 0)[1], b = at(u, 1)[1]; return max(0, min(1, (y - a) / (b - a))); };
  const halfAt = (z, y) => { const u = (z - STERN) / LEN; return at(u, tAt(u, y))[0]; };

  // name along the top of the picture, the lit sign below it, then a patch of lamplight
  const NAME = [0, 0.625, 1, 1], SIGN = [0, 0.25, 1, 0.58], LAMP = [0.4, 0.05, 0.6, 0.15];
  function picture(name) {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 256;
    const c = cv.getContext('2d');
    c.fillStyle = '#f6efdd'; c.fillRect(0, 0, 512, 100);
    c.fillStyle = '#17150f'; c.fillRect(0, 100, 512, 96);
    c.fillStyle = '#ffe9a0'; c.fillRect(0, 196, 512, 60);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'bold 72px Georgia, serif'; c.fillStyle = '#3a2612'; c.fillText(name, 256, 52, 470);
    c.font = 'bold 66px Arial'; c.fillStyle = '#ffb52e'; c.fillText('Na Selo', 256, 151);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }

  return function makeFerryMesh(name, paint, trim) {
    const kinds = {};       // what each part is made of: solid, glass, board or glow
    const O = new THREE.Object3D(), v = new THREE.Vector3(), nm = new THREE.Matrix3(), tone = new THREE.Color();
    function put(kind, geo, colour, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, k = 1) {
      const b = kinds[kind] || (kinds[kind] = { P: [], N: [], C: [], U: [], I: [] });
      O.position.set(x, y, z); O.rotation.set(rx, ry, rz); O.scale.set(k, k, 1); O.updateMatrix();
      nm.getNormalMatrix(O.matrix);
      const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv, from = b.P.length / 3;
      const patch = Array.isArray(colour) ? colour : null;
      tone.set(patch ? 0xffffff : colour);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(O.matrix); b.P.push(v.x, v.y, v.z);
        v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); b.N.push(v.x, v.y, v.z);
        b.C.push(tone.r, tone.g, tone.b);
        if (patch) b.U.push(patch[0] + (patch[2] - patch[0]) * uv.getX(i), patch[1] + (patch[3] - patch[1]) * uv.getY(i));
      }
      const count = geo.index ? geo.index.count : p.count;
      for (let i = 0; i < count; i++) b.I.push(from + (geo.index ? geo.index.getX(i) : i));
      geo.dispose();
    }
    const box = (c, w, h, d, x, y, z, rx, ry, rz) => put('solid', new THREE.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz);
    const pane = (w, h, d, x, y, z) => put('glass', new THREE.BoxGeometry(w, h, d), 0xffffff, x, y, z);
    const rod = (c, r, h, x, y, z, rx, rz, r2 = r) => put('solid', new THREE.CylinderGeometry(r2, r, h, 10), c, x, y, z, rx, 0, rz);
    const board = (patch, w, h, x, y, z, ry, kind = 'board') => put(kind, new THREE.PlaneGeometry(w, h), patch, x, y, z, 0, ry);
    // a curved sheet: f(a, b) is the point on it, a and b from 0 to 1
    function sheet(c, na, nb, f) {
      const P = [], I = [];
      for (let j = 0; j <= nb; j++) for (let i = 0; i <= na; i++) P.push(...f(i / na, j / nb));
      for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) {
        const p = j * (na + 1) + i, q = p + na + 1;
        I.push(p, q, p + 1, q, q + 1, p + 1);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setIndex(I);
      g.computeVertexNormals();
      put('solid', g, c);
    }

    // ---- the hull, in bands from the keel up, the same on both sides ----
    const band = (c, rows, a, b, inset = 0) => {
      for (const s of [-1, 1]) sheet(c, 28, rows, (u, j) => {
        const t = a(u) + (b(u) - a(u)) * j, p = at(u, t);
        return [s * max(0, p[0] - inset), p[1], p[2] - (u > 0.5 ? inset : 0)];
      });
    };
    const wet = u => tAt(u, 0.2);
    band(0x5b2a22, 3, () => 0, wet);
    band(paint, 5, wet, () => 0.8);
    band(trim, 1, () => 0.8, () => 0.87);
    band(CREAM, 1, () => 0.87, () => 1);
    band(CREAM, 3, u => tAt(u, DECK - 0.05), () => 1, 0.05);                    // the inside of it
    sheet(paint, 8, 8, (a, j) => { const p = at(0, j); return [(a * 2 - 1) * p[0], p[1], p[2]]; });   // stern
    const planks = [0xb98d5c, 0xae8252, 0xc09566, 0xb48858], WIDE = 12;
    sheet(0x6b4a2c, 20, 1, (u, a) => { const p = at(u, tAt(u, DECK - 0.02)); return [(a * 2 - 1) * max(0, p[0] - 0.03), DECK - 0.012, p[2] - 0.03]; });
    for (let i = 0; i < WIDE; i++) sheet(planks[i * 3 % 4], 16, 1, (u, a) => {
      const p = at(u, tAt(u, DECK));
      return [((i + 0.04 + a * 0.92) / WIDE * 2 - 1) * max(0, p[0] - 0.03), DECK, p[2] - 0.03];
    });
    // the covered bow, and the bulkhead that closes it off
    sheet(WOOD, 10, 6, (a, b) => { const p = at(0.8 + 0.2 * a, 0.965); return [(b * 2 - 1) * max(0, p[0] - 0.02), p[1] + 0.03 * (1 - pow(b * 2 - 1, 2)), p[2] - 0.02]; });
    const bow = at(0.8, 0.965);
    sheet(WOOD, 6, 5, (a, j) => { const y = DECK + (bow[1] - DECK) * j; return [(a * 2 - 1) * max(0, halfAt(bow[2] - 0.02, y) - 0.08), y, bow[2] - 0.02]; });
    const rim = [];
    for (let i = 0; i <= 14; i++) rim.push(new THREE.Vector3(...at(i / 14, 1)));
    for (let i = 13; i >= 0; i--) { const p = at(i / 14, 1); rim.push(new THREE.Vector3(-p[0], p[1], p[2])); }
    const pipe = (c, pts, n, r) => put('solid', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, 6), c);
    pipe(WOOD, rim, 56, 0.05);
    pipe(WOOD, [rim[0], new THREE.Vector3(0, rim[0].y + 0.02, rim[0].z - 0.02), rim[28]], 4, 0.05);
    for (const s of [-1, 1]) {
      board(NAME, 0.95, 0.185, s * 1.155, 0.82, -0.15, s * PI / 2);
      for (const z of [-1.3, 1]) { rod(ROPE, 0.06, 0.34, s * 1.17, 0.55, z); rod(ROPE, 0.012, 0.4, s * 1.17, 0.88, z); }
    }
    board(NAME, 1.05, 0.205, 0, 0.8, STERN - 0.015, PI);

    // ---- the cabin: open doorways amidships, a windscreen, benches and the wheel ----
    const Z0 = -2.2, Z1 = 1.6, R = 0.94, TOP = 2.6, SILL = 1.36;
    for (const s of [-1, 1]) {
      for (const [a, b] of [[Z0, -0.6], [0.5, Z1]]) {
        box(WOOD, 0.05, 0.34, b - a, s * R, 1.17, (a + b) / 2);
        box(BRASS, 0.07, 0.025, b - a, s * R, 1.35, (a + b) / 2);
      }
      for (const z of [Z0, -1.4, -0.6, 0.5, Z1]) {
        const foot = z === Z1 ? 1 : DECK;
        box(WOOD, 0.07, TOP - foot, 0.08, s * min(R, halfAt(z, 1) - 0.07), (TOP + foot) / 2, z);
      }
      for (const [a, b] of [[Z0, -1.4], [-1.4, -0.6], [0.5, Z1]]) pane(0.02, TOP - SILL, b - a - 0.08, s * R, (TOP + SILL) / 2, (a + b) / 2);
      box(trim, 0.08, 0.1, Z1 - Z0 + 0.1, s * R, TOP - 0.02, (Z0 + Z1) / 2);
      const bench = (a, b) => {
        const m = (a + b) / 2, l = b - a;
        box(WOOD, 0.4, 0.06, l, s * 0.68, 0.95, m);
        box(CREAM, 0.05, 0.38, l, s * 0.52, 0.73, m);
        box(trim, 0.35, 0.05, l - 0.1, s * 0.68, 1, m);
        for (const y of [1.12, 1.25]) box(WOOD, 0.035, 0.08, l, s * 0.88, y, m);
      };
      bench(-2.1, -0.65);
      if (s < 0) bench(0.55, 1.5);
      rod(BRASS, 0.02, TOP - DECK, s * 0.42, (TOP + DECK) / 2, -0.6);
      for (let i = 0; i < 8; i++)                                              // life ring
        put('solid', new THREE.TorusGeometry(0.2, 0.05, 6, 3, PI / 4), i % 2 ? 0xfafaf6 : RED, s * 1.02, 1.3, -1.4, 0, PI / 2, i * PI / 4);
    }
    sheet(WOOD, 6, 5, (a, j) => { const y = DECK + 0.8 * j; return [(a * 2 - 1) * min(R, halfAt(Z1, y) - 0.05), y, Z1]; });
    box(BRASS, R * 2, 0.025, 0.07, 0, 1.35, Z1);
    pane(R * 2 - 0.08, TOP - SILL, 0.02, 0, (TOP + SILL) / 2, Z1);
    box(WOOD, 0.045, TOP - SILL, 0.05, 0, (TOP + SILL) / 2, Z1);
    // a cream roof with rounded corners, and the boat's own colour laid on top
    const w = 1.12, l = 2.12, q = 0.35, roof = new THREE.Shape();
    roof.moveTo(-w + q, -l); roof.lineTo(w - q, -l); roof.quadraticCurveTo(w, -l, w, -l + q);
    roof.lineTo(w, l - q); roof.quadraticCurveTo(w, l, w - q, l); roof.lineTo(-w + q, l);
    roof.quadraticCurveTo(-w, l, -w, l - q); roof.lineTo(-w, -l + q); roof.quadraticCurveTo(-w, -l, -w + q, -l);
    for (const [c, deep, y, k] of [[CREAM, 0.03, 2.72, 1], [paint, 0.05, 2.84, 0.9]])
      put('solid', new THREE.ExtrudeGeometry(roof, { depth: deep, curveSegments: 5, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.04, bevelSegments: 2 }),
        c, 0, y, -0.28, PI / 2, 0, 0, k);
    box(0x25282b, 1.45, 0.28, 0.14, 0, 3.02, 1.5);
    board(SIGN, 1.38, 0.24, 0, 3.02, 1.58, 0, 'glow');
    box(WOOD, 0.5, 0.72, 0.26, 0.55, DECK + 0.36, 1.42);                       // the wheel on its stand
    put('solid', new THREE.TorusGeometry(0.24, 0.025, 6, 20), WOOD, 0.55, 1.44, 1.24);
    for (let i = 0; i < 4; i++) rod(WOOD, 0.014, 0.64, 0.55, 1.44, 1.24, 0, i * PI / 4);
    put('solid', new THREE.SphereGeometry(0.045, 8, 6), BRASS, 0.55, 1.44, 1.24);
    // the bow lamp, and a flag at the stern
    const [, ly, lz] = at(0.93, 1);
    rod(BRASS, 0.03, 0.3, 0, ly + 0.12, lz);
    rod(BRASS, 0.095, 0.03, 0, ly + 0.26, lz);
    put('glow', new THREE.CylinderGeometry(0.075, 0.075, 0.16, 10), LAMP, 0, ly + 0.34, lz);
    rod(BRASS, 0.1, 0.09, 0, ly + 0.46, lz, 0, 0, 0.02);
    rod(WOOD, 0.018, 0.75, 0, 1.48, STERN - 0.08, -0.25, 0);
    sheet(trim, 8, 2, (a, b) => [0.05 * Math.sin(a * 5), 1.57 + b * 0.26 - a * 0.04, STERN - 0.16 - a * 0.42]);

    const g = new THREE.Group(), map = picture(name);
    const finish = { solid: solidM, glass: glassM, board: new THREE.MeshLambertMaterial({ map }), glow: new THREE.MeshBasicMaterial({ map }) };
    for (const kind in kinds) {
      const b = kinds[kind], geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(b.P, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.N, 3));
      if (kind === 'solid') geo.setAttribute('color', new THREE.Float32BufferAttribute(b.C, 3));
      if (b.U.length) geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.U, 2));
      geo.setIndex(b.I);
      geo.translate(0, 0, -0.3);          // so the bow stops short of the road bridge at Spring Landing
      const m = new THREE.Mesh(geo, finish[kind]);
      m.castShadow = m.receiveShadow = kind === 'solid';
      g.add(m);
    }
    g.name = name;
    return g;
  };
})();

// Four launches, spread down the river, half of them heading each way, so a
// landing is never long without one.
for (let i = 0; i < 4; i++) {
  const mesh = makeFerryMesh(FERRY_NAMES[i], FERRY_BLUE, FERRY_ORANGE);
  mesh.visible = false;
  scene.add(mesh);
  const at = Math.round((i / 4) * (FERRY.stops.length - 1));
  FERRY.boats.push({ mesh, name: FERRY_NAMES[i], bob: 0, s: FERRY.stops[at].d, dir: i % 2 ? -1 : 1,
                     wait: 1 + i * 1.5, target: at, atStop: FERRY.stops[at],
                     x: FERRY.stops[at].jx, z: FERRY.stops[at].jz, yaw: 0 });
}

// Which landing is next in the direction a boat is going? At the two ends it
// turns round and works back up the river.
function ferryNextTarget(f) {
  const i = FERRY.stops.indexOf(f.atStop);
  let n = i + f.dir;
  if (n < 0 || n >= FERRY.stops.length) { f.dir = -f.dir; n = i + f.dir; }
  f.target = n;
}

// The river is wide enough for two launches to pass abreast: a boat keeps to
// the side of the centreline that matches its direction, the way traffic
// keeps to one side of a road, so boats heading opposite ways clear each
// other instead of needing to queue.
const FERRY_LANE = 2.0;
const FERRY_Y = -0.36;   // the hull floats at the level of the water (WATER_Y in landscape.js)
const FERRY_DECK = 0.54;  // the deck above that, where a passenger's feet are
// Boats travelling the *same* way share a lane and still can't overtake, so
// a following boat's desired move is capped against the one ahead of it.
// Boats heading opposite ways are in different lanes and never need this.
const FERRY_GAP = 7.2;    // a boat's length with its flag, and a little water
let ferryClock = 0;

// Has the water got as far as `s` metres down the river, with room for a boat?
function ferryWet(s) { return RIVER.flowing && RIVER.fillDist >= SPRING_DIST + Math.min(s + 4, FERRY.length); }
// The service only starts once the river runs its full length. Until then each boat
// waits at its landing. In a lobby others may have a full river already, so there
// the boats run regardless and are only hidden where it is still dry here.
function ferryRunning() { return RIVER.flowing && RIVER.fillDist === Infinity; }

// Move a set of boats on by dt: their waits, their runs and the gaps between them
function ferryStep(boats, dt) {
  for (const f of boats) {
    if (f.wait > 0) {
      f.ns = f.s;
      f.wait -= dt;
      if (f.wait <= 0) { ferryNextTarget(f); f.atStop = null; }
    } else {
      const goal = FERRY.stops[f.target].d;
      const step = FERRY.speed * dt;
      f.ns = Math.abs(goal - f.s) <= step ? goal : f.s + Math.sign(goal - f.s) * step;
    }
  }
  // Boats can't pass each other, so their order along the river never
  // changes — resolve neighbour pairs left-to-right then right-to-left so
  // a boat squeezed from both sides settles instead of overlapping either.
  const order = boats.slice().sort((a, b) => a.s - b.s);
  for (let i = 0; i < order.length - 1; i++) {
    const a = order[i], b = order[i + 1];
    if (a.dir !== b.dir) continue;   // different lanes — free to pass
    if (b.ns - a.ns < FERRY_GAP) {
      const mid = (a.ns + b.ns) / 2;
      a.ns = Math.min(a.ns, mid - FERRY_GAP / 2);
      b.ns = Math.max(b.ns, mid + FERRY_GAP / 2);
    }
  }
  for (let i = order.length - 1; i > 0; i--) {
    const a = order[i - 1], b = order[i];
    if (a.dir !== b.dir) continue;
    if (b.ns - a.ns < FERRY_GAP) a.ns = Math.min(a.ns, b.ns - FERRY_GAP);
  }
  for (const f of boats) {
    f.v = Math.abs(f.ns - f.s) / dt;
    f.s = f.ns;
    if (f.wait <= 0) {
      const goal = FERRY.stops[f.target].d;
      // held short of the dock by a boat still occupying the lane ahead —
      // wait for the lane to clear rather than counting this as arrival
      if (Math.abs(goal - f.s) < 0.05) {
        f.s = goal;
        f.atStop = FERRY.stops[f.target];
        f.wait = FERRY.dock;
      }
    }
  }
}

// ---- in a lobby everyone shares the host's boats ----
// FERRY.sim is where the boats really are. Every device works it out by the same
// rules on the real clock, and the host says once a second how it stands, so they
// cannot drift apart and a new host just carries on. The boats that are drawn
// follow it, easing off any difference instead of jumping.
FERRY.sim = null;
FERRY.sendT = 0;
FERRY.drawn = 0;
function ferryRun() {
  const now = performance.now();
  if (!FERRY.sim) {
    FERRY.sim = FERRY.boats.map(f => ({ s: f.s, dir: f.dir, wait: f.wait, target: f.target, atStop: f.atStop, v: 0 }));
    FERRY.at = now;
  }
  // also makes up for the time a hidden tab was asleep
  const gone = Math.min(600, (now - FERRY.at) / 1000), n = Math.ceil(gone / 0.05);
  for (let i = 0; i < n; i++) ferryStep(FERRY.sim, gone / n);
  FERRY.at = now;
}
function ferrySnapshot() {
  ferryRun();
  return FERRY.sim.map(g => [+g.s.toFixed(2), g.dir, g.wait > 0 ? +Math.max(0.01, g.wait).toFixed(2) : 0, g.target]);
}
function ferryNews(list) {
  if (!Array.isArray(list)) return;      // an older version says nothing of its boats
  ferryRun();
  FERRY.sim.forEach((g, i) => {
    const d = list[i];
    if (!d || !FERRY.stops[d[3]]) return;
    [g.s, g.dir, g.wait, g.target] = d;
    g.atStop = g.wait > 0 ? FERRY.stops[g.target] : null;
  });
}
// How far round its whole trip, there and back, a boat is
function ferryLap(f) {
  const d0 = FERRY.stops[0].d, d1 = FERRY.stops[FERRY.stops.length - 1].d;
  return f.dir > 0 ? f.s - d0 : d1 - d0 + d1 - f.s;
}
// Bring the boat that is drawn along behind the real one. It never goes backwards:
// if it is ahead it slows down until the other has caught up.
function ferryFollow(f, g, dt) {
  const d0 = FERRY.stops[0].d, d1 = FERRY.stops[FERRY.stops.length - 1].d, lap = 2 * (d1 - d0);
  const at = ferryLap(f);
  let off = ((ferryLap(g) - at) % lap + lap) % lap;
  if (off > lap / 2) off -= lap;
  const steady = g.v * dt;
  let step = Math.max(0, steady + (off - steady) * Math.min(1, dt * 3));
  if (off > 0) step = Math.min(off, Math.max(step, dt * 2));   // and no creeping up to a landing
  const far = Math.abs(off) > 30;                              // just joined: straight to the right place
  if (far || Math.abs(off - step) < 1e-6) { f.s = g.s; f.dir = g.dir; }
  else {
    const u = (at + step) % lap;
    f.dir = u > 0 && u <= lap / 2 ? 1 : -1;
    f.s = f.dir > 0 ? d0 + u : u > 0 ? d1 - (u - lap / 2) : d0;
  }
  f.wait = g.wait;
  f.target = g.target;
  f.atStop = far || Math.abs(off - step) < 2 ? g.atStop : null;
  return far;
}
// the launch another player is riding, or null; its deck is ferryDeckY(boat) high.
// Where my own river is still dry the boat is there too, only not to be seen.
function ferryOf(rp) { return rp.tgt && FERRY.boats[rp.tgt.fr] || null; }
function ferryDeckY(f) { return FERRY_Y + f.bob + FERRY_DECK; }

function updateFerries(dt) {
  ferryClock += dt;
  const called = ferry && ferry.atStop;
  if (net.mode) {
    ferryRun();
    dt = FERRY.drawn ? Math.min(0.25, (FERRY.at - FERRY.drawn) / 1000) : 0;   // real time, however slow the frames
    FERRY.drawn = FERRY.at;
    if (net.mode === 'host' && (FERRY.sendT -= dt) <= 0) {
      FERRY.sendT = 1;
      hostBroadcast({ t: 'fer', b: ferrySnapshot() });
    }
  } else {
    if (FERRY.sim) {                     // on my own again: carry on from where they had got to
      FERRY.boats.forEach((f, i) => { const { s, dir, wait, target, atStop } = FERRY.sim[i]; Object.assign(f, { s, dir, wait, target, atStop }); });
      FERRY.sim = null;
      FERRY.drawn = 0;
    }
    if (ferryRunning()) ferryStep(FERRY.boats, dt);
  }
  for (let i = 0; i < FERRY.boats.length; i++) {
    const f = FERRY.boats[i];
    const jump = !!net.mode && ferryFollow(f, FERRY.sim[i], dt);
    f.mesh.visible = ferryWet(f.s) || f === ferry;
    if (!RIVER.flowing && !net.mode) continue;
    const p = riverAt(f.s);
    // offset across the channel by direction, not just sat on the centreline —
    // this is what actually keeps opposite-direction boats clear of each other
    f.x = p.x - p.dz * FERRY_LANE * f.dir;
    f.z = p.z + p.dx * FERRY_LANE * f.dir;
    // pointing the way it is going, which is backwards on the return leg
    const heading = Math.atan2(p.dx, p.dz) + (f.dir < 0 ? Math.PI : 0);
    let turn = heading - f.yaw;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    f.yaw += turn * (jump ? 1 : Math.min(1, dt * 3));
    f.bob = Math.sin(ferryClock * 1.3 + f.x * 0.05) * 0.025;       // riding the water
    f.mesh.position.set(f.x, FERRY_Y + f.bob, f.z);
    f.mesh.rotation.y = f.yaw;
  }
  // riding one: you stand on the deck and the river does the walking
  if (ferry) {
    pos.set(ferry.x, ferryDeckY(ferry) + PLAYER.height, ferry.z);
    vel.y = 0;
    if (ferry.atStop && !called) toast(`Now calling at ${ferry.atStop.name}`);
  }
}

function boardFerry(f) {
  ferry = f;
  // face the way the boat is pointing — otherwise you keep whatever look
  // direction you had on the jetty, which is rarely the way it's about to sail
  yaw = f.yaw + Math.PI;
  pitch = 0;
  toast('Aboard the ferry — press E at any landing to step ashore.');
}
function leaveFerry() {
  if (!ferry) return;
  const st = ferry.atStop || FERRY.stops[ferry.target];
  const [x, z] = ashoreAt(st);
  pos.set(x, PLAYER.height + 0.4, z);
  vel.y = 0;
  ferry = null;
}
// Each passenger has a place of their own on the jetty, so that a boatful getting
// off together does not end up on one spot. Whoever is aboard with me is counted
// in the same order on every screen; anybody standing there already is skipped.
function ashoreAt(st) {
  const p = riverAt(st.d), mine = FERRY.boats.indexOf(ferry), others = [...remotePlayers.values()];
  const spots = [[0, 0], [0, 0.85], [0, -0.85], [0.62, 0.42], [-0.62, 0.42], [0.62, -0.42], [-0.62, -0.42]]
    .map(([a, b]) => [st.jx + p.dz * a + p.dx * b, st.jz - p.dx * a + p.dz * b]);
  const aboard = net.mode ? [myId(), ...others.filter(r => r.tgt && r.tgt.fr === mine).map(r => r.id)].sort() : [];
  const first = Math.max(0, aboard.indexOf(myId()));
  const taken = ([x, z]) => others.some(r => r.cur && !(r.tgt && r.tgt.fr >= 0) && Math.hypot(r.cur.x - x, r.cur.z - z) < 0.5);
  for (let i = 0; i < spots.length; i++) { const s = spots[(first + i) % spots.length]; if (!taken(s)) return s; }
  return spots[0];
}
// true while the launch you are on is tied up and you may get off
function ferryDocked() { return !!ferry && ferry.wait > 0.3 && !!ferry.atStop; }

// press-E spots for the ferry (called from nearestInteract)
function riverInteract(cand, grounded) {
  if (!ferryRunning() || !grounded || ferry) return;
  for (const f of FERRY.boats) {
    if (f.wait <= 0.3 || !f.atStop) continue;
    // anywhere on the jetty or the bank beside it; the far bank is over 10 m away
    const d = Math.hypot(pos.x - f.atStop.jx, pos.z - f.atStop.jz);
    if (d < 7.5) cand(pos.x, pos.z, 99, `Press E to board the ferry at ${f.atStop.name}`, () => boardFerry(f), -d);
  }
}
