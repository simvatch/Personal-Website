// streets.js — Tarmac, pavements, kerbs, street lamps and the paving of Restaurant Row
// Part of Na Selo. Files share one global scope and load in order (see index.html).
//
// Everything here is worked out from the roads that already exist (roadRects):
// pavements run 2.4 m either side of every road, and stop where a building, the
// river or a sports ground is in the way. What the rest of the game uses:
//   STREET.pave        [x0, x1, z0, z1, kind] of every slab of paving
//   STREET.lamps       [x, z] of every street lamp
//   STREET.setDead     which lamps are out (a quest in townsfolk.js)
//   STREET.hang        lanterns that hang elsewhere, on the piers (bridges.js)
//   STREET.night(n)    0 by day, 1 after dark: lamps, pools of light, glow
//   paveLift(x, z)     how far the paving stands above the ground here
'use strict';

const STREET = (() => {
  const TOP = 0.12, W = 2.4;                    // height of the paving, width of a pavement
  let seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  // ==================== textures ====================
  const S = 512;
  function noise(cells, sd) {                    // smooth noise that repeats without a seam
    let s = sd;
    const g = Float32Array.from({ length: cells * cells }, () => (s = s * 16807 % 2147483647) / 2147483647);
    const out = new Float32Array(S * S), f = t => t * t * (3 - 2 * t);
    for (let y = 0; y < S; y++) {
      const v = y / S * cells, j = v | 0, b = f(v - j), J = (j + 1) % cells;
      for (let x = 0; x < S; x++) {
        const u = x / S * cells, i = u | 0, a = f(u - i), I = (i + 1) % cells;
        out[y * S + x] = (g[j * cells + i] * (1 - a) + g[j * cells + I] * a) * (1 - b)
                       + (g[J * cells + i] * (1 - a) + g[J * cells + I] * a) * b;
      }
    }
    return out;
  }
  const N = { big: noise(5, 11), mid: noise(19, 5), fine: noise(96, 9), grit: noise(230, 3) };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function tex(cv, srgb) {
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const hash = n => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5; return s - Math.floor(s); };
  // paint(x, y, i) gives [r, g, b, height]; the heights become a normal map
  function surface(paint, bump) {
    const c = canvas(S, S), x = c.getContext('2d'), im = x.createImageData(S, S), A = im.data, H = new Float32Array(S * S);
    for (let j = 0, i = 0; j < S; j++) for (let k = 0; k < S; k++, i++) {
      const p = paint(k, j, i);
      const o = i * 4;
      A[o] = p[0]; A[o + 1] = p[1]; A[o + 2] = p[2]; A[o + 3] = 255;
      H[i] = p[3];
    }
    x.putImageData(im, 0, 0);
    const c2 = canvas(S, S), y = c2.getContext('2d'), nm = y.createImageData(S, S), B = nm.data, M = S - 1;
    for (let j = 0, i = 0; j < S; j++) for (let k = 0; k < S; k++, i++) {
      const dx = (H[j * S + ((k - 1) & M)] - H[j * S + ((k + 1) & M)]) * bump;
      const dy = (H[((j + 1) & M) * S + k] - H[((j - 1) & M) * S + k]) * bump;
      const l = Math.sqrt(dx * dx + dy * dy + 1), o = i * 4;
      B[o] = (dx / l * 0.5 + 0.5) * 255; B[o + 1] = (0.5 - dy / l * 0.5) * 255; B[o + 2] = (0.5 / l + 0.5) * 255; B[o + 3] = 255;
    }
    y.putImageData(nm, 0, 0);
    return { map: tex(c, true), normalMap: tex(c2) };
  }
  const tarmac = surface((k, j, i) => {
    const g = N.grit[i], f = N.fine[i];
    let v = 76 + (N.big[i] - 0.5) * 16 + (N.mid[i] - 0.5) * 12 + (f - 0.5) * 20, h = f * 0.5 + g * 0.5;
    if (g > 0.8) v += (g - 0.8) * 190;                                        // pale chippings
    if (g < 0.17) { v -= 13; h -= 0.25; }
    if (Math.abs(N.mid[i] - 0.5 + (f - 0.5) * 0.12) < 0.011 && N.big[i] > 0.68) { v -= 22; h -= 0.5; }   // a few hairline cracks
    return [v * 1.02, v, v, h];
  }, 1.1);
  const SW = S / 4, SH = S / 6;                  // one slab, in pixels
  const slabs = surface((k, j, i) => {
    const r = Math.floor(j / SH), u = (k + r * SW / 2) % S, c = Math.floor(u / SW);
    const d = Math.min(u - c * SW, (c + 1) * SW - u, j - r * SH, (r + 1) * SH - j);
    const t = hash(r * 97 + c * 13), e = smooth(0.7, 2.6, d);
    const v = 178 + t * 26 + (N.mid[i] - 0.5) * 20 + (N.fine[i] - 0.5) * 16 + (N.big[i] - 0.5) * 14 - (N.grit[i] > 0.9 ? 16 : 0);
    return [112 + (v - 112) * e, 103 + (v * 0.955 - 103) * e, 86 + (v * 0.85 - 86) * e, e * (0.9 + t * 0.1) + N.fine[i] * 0.08];
  }, 1.6);
  const bricks = surface((k, j, i) => {          // herringbone
    const q = S / 16, x = k / q, y = j / q, a = Math.floor(x), b = Math.floor(y), t = (((a - b) % 4) + 4) % 4;
    const [x0, y0, w, h] = [[a, b, 2, 1], [a - 1, b, 2, 1], [a, b - 1, 1, 2], [a, b, 1, 2]][t];
    const id = ((x0 + 16) % 16) * 31 + ((y0 + 16) % 16) * 177 + w;
    const d = Math.min(x - x0, x0 + w - x, y - y0, y0 + h - y) * q, e = smooth(0.7, 3, d);
    const s = 0.84 + hash(id) * 0.3 + (N.fine[i] - 0.5) * 0.16 + (N.mid[i] - 0.5) * 0.1;
    return [128 + (202 * s - 128) * e, 112 + (134 * s - 112) * e, 92 + (92 * s - 92) * e, e * (0.85 + hash(id) * 0.15) + N.fine[i] * 0.1];
  }, 1.7);
  // Slow, wide variation in the shade, so the repeat never shows
  function ground(set, size, amount) {
    const m = new THREE.MeshStandardMaterial({ ...set, roughness: 0.88 });
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGround;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvGround = transformed.xz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vGround;
float gHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float gNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(gHash(i), gHash(i + vec2(1, 0)), f.x), mix(gHash(i + vec2(0, 1)), gHash(i + 1.0), f.x), f.y);
}`).replace('#include <map_fragment>', `#include <map_fragment>
diffuseColor.rgb *= 1.0 + (gNoise(vGround * 0.17) * 0.6 + gNoise(vGround * 0.55) * 0.4 - 0.5) * ${amount.toFixed(2)};`);
    };
    m.customProgramCacheKey = () => 'ground' + amount;
    m.userData.size = size;
    return m;
  }
  const roadM = ground(tarmac, 3, 0.42), paveM = ground(slabs, 2.7, 0.2), rowM = ground(bricks, 2.4, 0.24);

  // ==================== where the paving goes ====================
  const rect = (minX, maxX, minZ, maxZ) => ({ minX, maxX, minZ, maxZ });
  const lots = [rect(-41, -25, -68, -58), rect(-99, -91, 3, 37), rect(-99, -91, -72, -38), rect(209, 217, -39, -9), rect(-42, -37, -35, -2)];
  const isLot = r => lots.some(l => r.minX >= l.minX - 0.6 && r.maxX <= l.maxX + 0.6 && r.minZ >= l.minZ - 0.6 && r.maxZ <= l.maxZ + 0.6);
  const roads = roadRects.slice();
  const ways = roads.filter(r => !isLot(r));
  const wide = ways.map(r => rect(r.minX - W, r.maxX + W, r.minZ - W, r.maxZ + W));
  // The square, the lane west to the village and the new way in from the ring road
  const row = [rect(39.2, 56.8, 41.2, 58.8), rect(3 + W, 39.2, 53.8, 57.2), rect(56.8, 71 - W, 53.8, 57.2)];
  // No paving here: buildings, car park backs, the river, and the sports grounds
  // that come right up to the road
  const keep = [
    ...rooms.map(r => rect(r.minX - 0.3, r.maxX + 0.3, r.minZ - 0.3, r.maxZ + 0.3)),
    rect(-110, -99, -80, 45),                                     // behind the two west car parks
    rect(-51.3, -38.5, 63, 90),                                   // the river and its road bridge
    rect(195, 205, -5, 5),                                        // the roundabout island
    rect(101.4, 138.6, -58, -50),                                 // paddock fence
    rect(151, 206, -115, -66),                                    // rowing lake
    rect(155, 203, -56.5, -40),                                   // archery field
    rect(159, 205, 67.1, 102),                                    // tennis courts
    rect(108.4, 115.6, 66.8, 74), rect(136.4, 143.1, 66.8, 74),   // two golf greens
    rect(112, 130, -80, -66.9),                                   // racecourse bend
    rect(140, 143.7, 34, 47), rect(110, 133, 50, 56.3),           // running track
  ];
  const uniq = a => [...new Set(a.map(v => +v.toFixed(3)))].sort((p, q) => p - q);
  const all = [...roads, ...wide, ...keep, ...row];
  const X = uniq(all.flatMap(r => [r.minX, r.maxX])), Z = uniq(all.flatMap(r => [r.minZ, r.maxZ]));
  const has = (list, x, z) => list.some(r => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ);
  // what each cell of the grid is: 0 nothing, 1 road, 2 pavement, 3 Restaurant Row
  const cell = X.slice(1).map((x1, i) => Z.slice(1).map((z1, j) => {
    const x = (X[i] + x1) / 2, z = (Z[j] + z1) / 2;
    return has(roads, x, z) ? 1 : has(keep, x, z) ? 0 : has(row, x, z) ? 3 : has(wide, x, z) ? 2 : 0;
  }));
  function slot(list, v) {
    if (!(v >= list[0] && v < list[list.length - 1])) return -1;
    let lo = 0, hi = list.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (list[m] <= v) lo = m; else hi = m; }
    return lo;
  }
  const kindAt = (x, z) => { if (ROUNDABOUT.part(x, z) === 'corner') return 2; const i = slot(X, x); if (i < 0) return 0; const j = slot(Z, z); return j < 0 ? 0 : cell[i][j]; };

  const pave = [];
  for (const kind of [2, 3]) for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < X.length - 1; i++) {
    if (cell[i][j] !== kind) continue;
    let k = i;
    while (k + 1 < X.length - 1 && cell[k + 1][j] === kind) k++;
    pave.push([X[i], X[k + 1], Z[j], Z[j + 1], kind]);
    i = k;
  }
  // Every edge of the paving: { alongX, at, a, b, road, side }, side pointing off it
  const edges = [];
  function findEdges(alongX, A, C, get) {
    for (let l = 0; l < C.length; l++) {
      let run = null;
      for (let i = 0; i < A.length; i++) {
        const inside = i < A.length - 1;
        const p = inside && l > 0 ? get(i, l - 1) : 0, q = inside && l < C.length - 1 ? get(i, l) : 0;
        const on = (p >= 2) !== (q >= 2), side = p >= 2 ? 1 : -1, road = on && (p >= 2 ? q : p) === 1;
        if (run && (!on || run.road !== road || run.side !== side)) { run.b = A[i]; edges.push(run); run = null; }
        if (on && !run) run = { alongX, at: C[l], a: A[i], b: 0, road, side };
      }
    }
  }
  findEdges(true, X, Z, (i, l) => cell[i][l]);
  findEdges(false, Z, X, (i, l) => cell[l][i]);

  // ==================== the roundabout ====================
  // The grid above only knows squares. Three corners of this one are paved over, up to
  // a round kerb; what is drawn below uses `kerbs`, the edges with the square ones taken out.
  const RB = ROUNDABOUT, MOUTH = Math.asin(4.5 / RB.r);         // half the avenue's width, as an angle
  // the arcs of kerb, from angle to angle (x is cos, z is sin)
  const arcs = [[0, Math.PI / 2], [Math.PI / 2, Math.PI - MOUTH], [Math.PI + MOUTH, Math.PI * 1.5]];
  const kerbs = edges.filter(({ alongX, at, a, b, road }) => {
    const u = at - (alongX ? RB.z : RB.x), m = (a + b) / 2 - (alongX ? RB.x : RB.z);
    if (!road || Math.abs(Math.abs(u) - RB.r) > 0.01 || Math.abs(m) > RB.r) return true;
    return alongX ? u < 0 && m > 0 : u > 0 && m < 0;             // the corner left open to the car park
  });
  for (const e of edges) {                                      // one edge down the whole east side: keep the open corner's half
    const i = kerbs.indexOf(e);
    if (i >= 0 && !e.alongX && e.road && Math.abs(e.at - RB.x - RB.r) < 0.01 && e.b > RB.z) kerbs[i] = { ...e, b: RB.z };
  }
  {
    const x0 = RB.x - RB.r, x1 = RB.x - Math.cos(MOUTH) * RB.r;  // the avenue's kerbs run on to meet the circle
    kerbs.push({ alongX: true, at: RB.z + 4.5, a: x0, b: x1, road: true, side: -1 }, { alongX: true, at: RB.z - 4.5, a: x0, b: x1, road: true, side: 1 });
  }
  // A band round the middle, from [radius, height] to [radius, height]; uv(r, a) or metres.
  // way: 1 if an upright one faces outwards, -1 if inwards
  function band(pl, [r0, y0], [r1, y1], a0, a1, uv, way = 1) {
    const n = Math.max(1, Math.ceil((a1 - a0) / 0.07)), up = r0 !== r1;
    const p = (r, y, a) => [RB.x + Math.cos(a) * r, y, RB.z + Math.sin(a) * r];
    for (let i = 0; i < n; i++) {
      const s = a0 + (a1 - a0) * i / n, t = a0 + (a1 - a0) * (i + 1) / n, m = (s + t) / 2;
      pl.quad([p(r0, y0, s), p(r0, y0, t), p(r1, y1, t), p(r1, y1, s)], up ? [0, 1, 0] : [Math.cos(m) * way, 0, Math.sin(m) * way], [uv(r0, s, 0), uv(r0, t, 0), uv(r1, t, 1), uv(r1, s, 1)]);
    }
  }
  const metres = size => (r, a) => [(RB.x + Math.cos(a) * r) / size, -(RB.z + Math.sin(a) * r) / size];

  // ==================== building it, a handful of big meshes ====================
  // A pile of flat four-cornered pieces that becomes one mesh
  function pile() {
    const P = [], NN = [], U = [], I = [];
    return {
      // corners a, b, c, d in turn, one normal, uv per corner
      quad(c, n, uv) {
        const s = P.length / 3;
        for (let i = 0; i < 4; i++) { P.push(...c[i]); NN.push(...n); U.push(...uv[i]); }
        // wound to face the way the normal points
        const e = [0, 1, 2].map(i => c[1][i] - c[0][i]), f = [0, 1, 2].map(i => c[2][i] - c[0][i]);
        const up = (e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2] > 0;
        I.push(...(up ? [s, s + 1, s + 2, s, s + 2, s + 3] : [s, s + 2, s + 1, s, s + 3, s + 2]));
      },
      flat(x0, x1, z0, z1, y, size) {            // textured in metres, so neighbours line up
        const c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
        this.quad(c.map(([x, z]) => [x, y, z]), [0, 1, 0], c.map(([x, z]) => [x / size, -z / size]));
      },
      decal(x0, x1, z0, z1, y, uv) {
        this.quad([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [0, 1, 0], uv);
      },
      add(geo, x, y, z) {
        const s = P.length / 3, p = geo.attributes.position, n = geo.attributes.normal, u = geo.attributes.uv;
        for (let i = 0; i < p.count; i++) { P.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z); NN.push(n.getX(i), n.getY(i), n.getZ(i)); U.push(u.getX(i), u.getY(i)); }
        for (const i of geo.index.array) I.push(s + i);
      },
      geometry() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
        g.setIndex(I);
        return g;
      },
      mesh(m, o = {}) {
        const b = new THREE.Mesh(this.geometry(), m);
        b.receiveShadow = !o.unlit;
        b.castShadow = !!o.shadow;
        b.renderOrder = o.order || 0;
        b.matrixAutoUpdate = false;
        scene.add(b);
        return b;
      },
    };
  }
  // Marks lying on the tarmac, each kind drawn a little nearer than the last
  const onTop = (m, n) => Object.assign(m, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n * 2 });

  // ---- the roads: the old plain planes come out, one textured mesh goes in ----
  {
    const old = [], P = pile();
    scene.traverse(o => { if (o.isMesh && o.material === roadMat) old.push(o); });
    for (const o of old) {
      const w = o.geometry.parameters.width / 2, d = o.geometry.parameters.height / 2, { x, y, z } = o.position;
      // clear of the dirt lanes that run underneath, except in the car parks, whose bays are painted
      P.flat(x - w, x + w, z - d, z + d, isLot(rect(x - w, x + w, z - d, z + d)) ? y : y + 0.01, roadM.userData.size);
      o.removeFromParent();
      o.geometry.dispose();
    }
    P.flat(RB.x - 5, RB.x + 5, RB.z - 5, RB.z + 5, 0.03, roadM.userData.size);   // the hole in the middle of the roundabout
    P.mesh(roadM);
  }
  // ---- the paving ----
  {
    const P = pile(), R = pile();
    for (const [x0, x1, z0, z1, kind] of pave)
      kind === 3 ? R.flat(x0, x1, z0, z1, TOP, rowM.userData.size) : P.flat(x0, x1, z0, z1, TOP, paveM.userData.size);
    // the corners of the roundabout, from the kerb out to the old square
    const size = paveM.userData.size, H = RB.r;
    for (const [a0, a1] of arcs) {
      const mid = Math.round((a0 + a1) / 2 / (Math.PI / 2) - 0.5) * Math.PI / 2 + Math.PI / 4;    // where the corner itself is
      const out = a => { const c = Math.cos(a), s = Math.sin(a), k = H / Math.max(Math.abs(c), Math.abs(s)); return [c * k, s * k]; };
      const line = [];
      for (const [f, t] of [[a0 + 0.004, mid], [mid, a1 - 0.004]]) for (let i = 0; i < 12; i++) line.push([f + (t - f) * i / 12, f + (t - f) * (i + 1) / 12]);
      for (const [s, t] of line) {
        const q = [out(s), [Math.cos(s) * H, Math.sin(s) * H], [Math.cos(t) * H, Math.sin(t) * H], out(t)];
        for (const o of [q[0], q[3]]) if (o[0] < -H + 0.01 && Math.abs(o[1]) < 4.95) o[1] = Math.sign(o[1]) * 4.5;   // square to the avenue
        const c = q.map(([x, z]) => [RB.x + x, TOP, RB.z + z]);
        P.quad(c, [0, 1, 0], c.map(([x, , z]) => [x / size, -z / size]));
      }
    }
    P.mesh(paveM);
    R.mesh(rowM);
  }
  // ---- kerbstones on the road side, a thin edging on the grass side ----
  let kerbM;
  {
    const cv = canvas(64, 8), c = cv.getContext('2d');
    c.fillStyle = '#d3cfc5'; c.fillRect(0, 0, 64, 8);
    c.fillStyle = '#847f76'; c.fillRect(0, 0, 1.6, 8);
    kerbM = new THREE.MeshLambertMaterial({ map: tex(cv, true) });
    const edgeM = new THREE.MeshLambertMaterial({ color: 0xa39a88 });
    const K = pile(), E = pile();
    for (const { alongX, at, a, b, road, side } of kerbs) {
      const w = road ? 0.2 : 0.1, h = road ? 0.145 : 0.13, inner = at - side * w, pl = road ? K : E, L = 0.9;
      const p = (s, y, t) => (alongX ? [s, y, t] : [t, y, s]), n = v => (alongX ? [0, 0, v] : [v, 0, 0]);
      const uv = [[a / L, 0], [b / L, 0], [b / L, 1], [a / L, 1]];
      pl.quad([p(a, h, inner), p(b, h, inner), p(b, h, at), p(a, h, at)], [0, 1, 0], uv);
      pl.quad([p(a, 0, at), p(b, 0, at), p(b, h, at), p(a, h, at)], n(side), uv);
      pl.quad([p(a, TOP, inner), p(b, TOP, inner), p(b, h, inner), p(a, h, inner)], n(-side), uv);
      for (const [s, dir] of [[a, -1], [b, 1]])      // the ends
        pl.quad([p(s, 0, inner), p(s, 0, at), p(s, h, at), p(s, h, inner)], alongX ? [dir, 0, 0] : [0, 0, dir], uv);
    }
    const along = r => (_, a, v) => [a * r / 0.9, v];
    for (const [a0, a1] of arcs) {
      const r = RB.r, uv = along(r);
      band(K, [r, 0.145], [r + 0.2, 0.145], a0, a1, uv);
      band(K, [r, 0], [r, 0.145], a0, a1, uv, -1);
      band(K, [r + 0.2, TOP], [r + 0.2, 0.145], a0, a1, uv);
    }
    {
      const r = RB.island, uv = along(36 * 0.9 / (Math.PI * 2));   // a whole number of stones
      band(K, [r - 0.22, 0.145], [r, 0.145], 0, Math.PI * 2, uv);
      band(K, [r, 0], [r, 0.145], 0, Math.PI * 2, uv);
    }
    K.mesh(kerbM);
    E.mesh(edgeM);
  }
  // ---- shade gathered along the kerb, and drains ----
  {
    const cv = canvas(4, 64), c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, 'rgba(22,17,10,.6)'); g.addColorStop(0.25, 'rgba(22,17,10,.28)'); g.addColorStop(1, 'rgba(22,17,10,0)');
    c.fillStyle = g; c.fillRect(0, 0, 4, 64);
    const gv = canvas(64, 32), d = gv.getContext('2d');
    d.fillStyle = '#3a3b3e'; d.fillRect(0, 0, 64, 32);
    d.fillStyle = '#0d0e10'; for (let i = 0; i < 7; i++) d.fillRect(5 + i * 8, 4, 4.5, 24);
    const shade = pile(), drains = pile();
    for (const [a0, a1] of arcs) {
      band(shade, [RB.r - 0.9, 0.042], [RB.r, 0.042], a0, a1, (r, a, v) => [a, v]);
      const m = (a0 + a1) / 2, w = 0.32 / RB.r;
      band(drains, [RB.r - 0.42, 0.045], [RB.r - 0.06, 0.045], m - w, m + w, (r, a, v) => [(a - m) / w / 2 + 0.5, v]);
    }
    band(shade, [RB.island + 0.9, 0.042], [RB.island, 0.042], 0, Math.PI * 2, (r, a, v) => [a, v]);
    for (const { alongX, at, a, b, road, side } of kerbs) {
      if (!road) continue;
      const lie = (pl, s0, s1, t0, t1, y) => {
        const p = (s, t) => (alongX ? [s, y, t] : [t, y, s]);
        pl.quad([p(s0, t0), p(s1, t0), p(s1, t1), p(s0, t1)], [0, 1, 0], [[0, 1], [1, 1], [1, 0], [0, 0]]);
      };
      lie(shade, a, b, at, at + side * 0.9, 0.042);
      for (let s = a + 7; s < b - 3; s += 18) lie(drains, s - 0.32, s + 0.32, at + side * 0.06, at + side * 0.42, 0.045);
    }
    shade.mesh(onTop(new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }), 2), { unlit: true });
    drains.mesh(Object.assign(new THREE.MeshLambertMaterial({ map: tex(gv, true) }), { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
  }
  // ---- worn wheel tracks ----
  {
    const cv = canvas(64, 4), c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 64, 0);
    g.addColorStop(0, 'rgba(14,14,16,0)'); g.addColorStop(0.5, 'rgba(14,14,16,.24)'); g.addColorStop(1, 'rgba(14,14,16,0)');
    c.fillStyle = g; c.fillRect(0, 0, 64, 4);
    const P = pile();
    for (const e of [-0.72, 0.72]) {               // round and round the island
      const r = (RB.r + RB.island) / 2 + e;
      band(P, [r - 0.35, 0.039], [r + 0.35, 0.039], 0, Math.PI * 2, (_, a, v) => [v, a]);
    }
    for (const way of ways) {
      if (way.round) continue;
      // the avenue stops where the roundabout begins
      const r = way.maxX > RB.x - RB.r && way.minX < RB.x - RB.r && way.minZ < RB.z && way.maxZ > RB.z ? { ...way, maxX: RB.x - RB.r } : way;
      const w = r.maxX - r.minX, d = r.maxZ - r.minZ, along = w > d;
      if (Math.max(w, d) < 20) continue;
      const mid = along ? (r.minZ + r.maxZ) / 2 : (r.minX + r.maxX) / 2;
      for (const s of [-1, 1]) for (const e of [-0.72, 0.72]) {
        const p = mid + s * Math.min(w, d) / 4 + e;
        if (along) P.decal(r.minX, r.maxX, p - 0.35, p + 0.35, 0.039, [[0, 0], [0, 1], [1, 1], [1, 0]]);
        else P.decal(p - 0.35, p + 0.35, r.minZ, r.maxZ, 0.039, [[0, 0], [1, 0], [1, 1], [0, 1]]);
      }
    }
    P.mesh(onTop(new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), color: 0, opacity: 0.45 }), 1), { unlit: true });   // black, or they would glow at night
  }
  // ---- the painted lines and crossings, chipped by years of tyres ----
  {
    const cv = canvas(S, S), c = cv.getContext('2d'), im = c.createImageData(S, S);
    for (let i = 0, o = 0; i < S * S; i++, o += 4) {
      im.data[o] = 240; im.data[o + 1] = 236; im.data[o + 2] = 222;
      im.data[o + 3] = 237 * smooth(0.26, 0.42, N.fine[i] * 0.55 + N.mid[i] * 0.3 + N.grit[i] * 0.15);
    }
    c.putImageData(im, 0, 0);
    const P = pile(), old = [];
    scene.traverse(o => { if (o.isMesh && (o.material === dashMat || o.material === zebraMat)) old.push(o); });
    for (const o of old) {
      const w = o.geometry.parameters.width / 2, d = o.geometry.parameters.height / 2, { x, z } = o.position;
      P.flat(x - w, x + w, z - d, z + d, 0.048, 2.3);
      o.removeFromParent();
      o.geometry.dispose();
    }
    // the roundabout: a line round the island, and a double row of dashes where you give way
    const uv = metres(2.3), R0 = RB.island + 0.45;
    band(P, [R0, 0.048], [R0 + 0.14, 0.048], 0, Math.PI * 2, uv);
    const dashes = (a0, a1) => {
      const n = Math.round((a1 - a0) * RB.r / 0.95), step = (a1 - a0) / n;
      for (const r of [RB.r - 0.05, RB.r + 0.3]) for (let i = 0; i < n; i++) band(P, [r, 0.048], [r + 0.2, 0.048], a0 + step * (i + 0.19), a0 + step * (i + 0.81), uv);
    };
    dashes(Math.PI - MOUTH, Math.PI + MOUTH);                                   // the avenue
    dashes(Math.PI * 1.5, Math.PI * 1.5 + Math.asin(8 / RB.r));                 // the road down to the lake
    dashes(Math.PI * 1.5 + Math.asin(9 / RB.r), Math.PI * 2 - 0.05);            // the car park
    P.mesh(onTop(new THREE.MeshLambertMaterial({ map: tex(cv, true) }), 3));
  }

  // ==================== street furniture ====================
  const iron = new THREE.MeshLambertMaterial({ color: 0x23332f });
  const near = (list, x, z, d) => list.some(([a, b]) => Math.hypot(a - x, b - z) < d);
  const inTheWay = (x, z, d) => obstacles.some(o => o.minY < 2 && x > o.minX - d && x < o.maxX + d && z > o.minZ - d && z < o.maxZ + d);
  // places to leave clear: doors, where you step off a bus, crossings, villagers and quest finds
  const clear = [
    ...doors.map(d => [d.x, d.z, 2.4]),
    ...[outerRoute, innerRoute, parkRoute].flatMap(r => r.stops.map(s => { const p = ringPos(r, s); return [p.x - p.dz * 5.2, p.z + p.dx * 5.2, 2]; })),
    ...[[0, -28], [0, 28], [28, 0], [-28, 0], [0, -74], [0, 74], [74, 0], [-72, 0]].map(([x, z]) => [x, z, 6]),
    ...npcs.map(n => [n.home.x, n.home.z, 1.4]),
    ...points.map(p => [p.x, p.z, 1.1]),
    [55, -113, 2],                                 // the Southfield sign
  ];
  const isClear = (x, z) => !clear.some(([a, b, d]) => Math.hypot(a - x, b - z) < d);

  // ---- lamps: every 26 m or so, turn and turn about down the two sides ----
  const lamps = [];
  const placeLamp = (x, z) => { lamps.push([+x.toFixed(2), +z.toFixed(2)]); addObstacle(x, z, 0.12, 0.12, 0, 3.6); };
  for (const p of [[40.4, 42.4], [55.6, 42.4], [40.4, 57.6], [55.6, 57.6], [18, 57], [27, 57], [63, 57]]) placeLamp(...p);
  for (const { alongX, at, a, b, road, side } of edges) {
    if (!road || b - a < 5) continue;
    for (let s = a + (side > 0 ? 5 : 16); s < b - 1.5; s += 26)
      for (const shift of [0, 2, -2, 4]) {                  // nudged along if something is in the way
        const c = at - side * 0.5, x = alongX ? s + shift : c, z = alongX ? c : s + shift;
        if (s + shift < a + 1 || s + shift > b - 1 || inTheWay(x, z, 0.7) || !isClear(x, z) || near(lamps, x, z, 11)) continue;
        placeLamp(x, z);
        break;
      }
  }
  {
    const P = pile(), part = (r0, r1, h, y) => [new THREE.CylinderGeometry(r0, r1, h, 8), y];
    const parts = [part(0.1, 0.14, 0.4, 0.3), part(0.045, 0.065, 3.2, 1.8), part(0.16, 0.06, 0.1, 3.42), part(0.03, 0.24, 0.2, 3.98)];
    for (const [x, z] of lamps) for (const [g, y] of parts) P.add(g, x, y, z);
    P.mesh(iron, { shadow: true });
  }
  // ---- their light: bulbs, haloes and pools on the ground ----
  // Lamps that are out leave all three. Pools are laid flat on the ground, which
  // costs next to nothing, where a hundred real lights would stop the game.
  const glowCv = canvas(128, 128);
  {
    const c = glowCv.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,190,105,.8)'); g.addColorStop(0.35, 'rgba(255,170,80,.36)'); g.addColorStop(1, 'rgba(255,150,60,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  }
  const glowTex = new THREE.CanvasTexture(glowCv);
  const bulbM = new THREE.MeshBasicMaterial({ map: (() => { const c = canvas(2, 2), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 2, 2); return tex(c, true); })() });
  const deadM = new THREE.MeshLambertMaterial({ color: 0x4a4c4a });
  const poolM = onTop(new THREE.MeshBasicMaterial({ map: glowTex, blending: THREE.AdditiveBlending, opacity: 0, fog: false }), 6);
  const haloM = new THREE.PointsMaterial({ map: glowTex, size: 2.6, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, fog: false });
  const festoonM = haloM.clone();
  festoonM.size = 0.7;
  const bulb = new THREE.CylinderGeometry(0.17, 0.12, 0.42, 8);
  let dead = new Set(), lit = [], amount = -1;
  const show = P => { const m = P.mesh(bulbM, { unlit: true }); return m; };
  const bulbs = show(pile()), deadBulbs = pile().mesh(deadM), pools = pile().mesh(poolM, { unlit: true, order: 3 });
  const haloes = new THREE.Points(new THREE.BufferGeometry(), haloM);
  haloes.matrixAutoUpdate = false;
  haloes.renderOrder = 4;
  scene.add(haloes);
  function dots(list) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3));
    return g;
  }
  function relight() {
    const B = pile(), D = pile(), Q = pile();
    lit = lamps.filter((l, i) => !dead.has(i));
    lamps.forEach(([x, z], i) => (dead.has(i) ? D : B).add(bulb, x, 3.68, z));
    for (const [x, z] of lit) Q.decal(x - 5, x + 5, z - 5, z + 5, TOP + 0.03, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    for (const [m, P] of [[bulbs, B], [deadBulbs, D], [pools, Q]]) { m.geometry.dispose(); m.geometry = P.geometry(); }
    haloes.geometry.dispose();
    haloes.geometry = dots(lit.map(([x, z]) => [x, 3.68, z]));
  }
  relight();
  // One real light, carried to whichever lamp you are nearest, so that people
  // and walls close to you catch some of it too
  const lampLight = new THREE.PointLight(0xffc27a, 0, 15, 1.6);
  lampLight.position.set(0, -50, 0);
  scene.add(lampLight);
  let at = null, bright = 0;
  // Lanterns hung away from the streets, [x, z, y]: they share the haloes and the one real
  // light. `pool` is a flat mesh for the light they throw on the boards under them.
  const hung = [], nightly = [];
  function hang(spots, pool) {
    const h = new THREE.Points(dots(spots.map(([x, z, y]) => [x, y, z])), haloM);
    h.matrixAutoUpdate = false;
    h.renderOrder = 4;
    scene.add(h);
    pool.material = poolM;
    pool.renderOrder = 3;
    hung.push(...spots);
    nightly.push(h, pool);
    for (const o of nightly) o.visible = amount > 0.01;
  }
  function carryLight(dt) {
    let best = null, d = 16;
    if (amount > 0.05) for (const l of [...lit, ...hung]) { const e = Math.hypot(l[0] - pos.x, l[1] - pos.z); if (e < d) { d = e; best = l; } }
    // keep the one we have unless another is clearly nearer, and fade between them
    if (at && (lit.includes(at) || hung.includes(at)) && best && Math.hypot(at[0] - pos.x, at[1] - pos.z) < d + 1.5) best = at;
    if (best !== at) {
      bright = Math.max(0, bright - dt * 3);
      if (bright === 0) { at = best; if (at) lampLight.position.set(at[0], at[2] || 3.5, at[1]); }
    } else bright = Math.min(at ? 1 : 0, bright + dt * 3);
    lampLight.intensity = bright * amount * (at && at[2] ? 10 : 16);
  }

  // ---- benches, planters and the café tables on the square ----
  const benches = [], paints = new Map();
  const paint = c => paints.get(c) || paints.set(c, new THREE.MeshLambertMaterial({ color: c })).get(c);
  function bench(x, z, ry) {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) fbox(g, 1.6, 0.05, 0.12, mat.woodL, 0, 0.58, -0.15 + i * 0.15);
    for (let i = 0; i < 2; i++) fbox(g, 1.6, 0.12, 0.04, mat.woodL, 0, 0.78 + i * 0.18, -0.24);
    for (const s of [-0.65, 0.65]) { fbox(g, 0.06, 0.46, 0.42, iron, s, 0.34, 0); fbox(g, 0.06, 0.5, 0.05, iron, s, 0.8, -0.26); }
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    scene.add(g);
    houseTransform(x, z, ry).addBox(0, -0.05, 0.82, 0.25, 0, 0.62);
    benches.push([x, z]);
  }
  function planter(x, z) {
    const g = new THREE.Group();
    fbox(g, 0.9, 0.48, 0.9, mat.woodD, 0, 0.36, 0);
    for (let i = 0; i < 9; i++) {
      const o = new THREE.Mesh(new THREE.SphereGeometry(0.13 + rnd() * 0.07, 7, 6), paint([0xd94848, 0xf0c030, 0xe88ac0, 0x4f8f3c, 0x3e7a34][i % 5]));
      o.position.set((rnd() - 0.5) * 0.7, 0.66 + rnd() * 0.16, (rnd() - 0.5) * 0.7);
      o.castShadow = true;
      g.add(o);
    }
    g.position.set(x, 0, z);
    scene.add(g);
    addObstacle(x, z, 0.5, 0.5, 0, 0.8);
  }
  bench(-13, 23.1, Math.PI); planter(-15.2, 23.2);
  bench(15, 23.1, Math.PI); planter(17.2, 23.2);
  bench(-14, -23.1, 0); planter(-16.2, -23.2);
  bench(16, -23.1, 0);
  bench(-55, -4.9, 0);
  bench(98, 6.4, Math.PI);
  bench(161, -6.4, 0);
  bench(48, 41.9, 0);
  function table(x, z, c) {
    const g = new THREE.Group();
    const post = (r0, r1, h, m, y) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 12), m); o.position.y = y; o.castShadow = true; g.add(o); };
    post(0.04, 0.06, 0.76, iron, 0.5); post(0.48, 0.48, 0.05, mat.white, 0.9); post(0.025, 0.025, 1.6, mat.woodL, 1.6);
    const top = new THREE.Mesh(new THREE.ConeGeometry(1.25, 0.5, 8), new THREE.MeshLambertMaterial({ color: c, flatShading: true }));
    top.position.y = 2.55;
    top.castShadow = true;
    g.add(top);
    for (const s of [-1, 1]) {
      fbox(g, 0.4, 0.06, 0.4, mat.woodL, s * 0.8, 0.55, 0);
      fbox(g, 0.06, 0.44, 0.06, iron, s * 0.8, 0.33, 0);
      fbox(g, 0.05, 0.5, 0.4, mat.woodL, s * 0.98, 0.8, 0);
    }
    g.position.set(x, 0, z);
    scene.add(g);
    addObstacle(x, z, 1.02, 0.45, 0, 1);
  }
  [[42.4, 45.2, 0xc23a34], [53.6, 45.2, 0x2f7f86], [42.4, 54.4, 0xe0a63a], [53.6, 54.4, 0xc23a34]].forEach(t => table(...t));
  // ---- string lights round the square ----
  {
    const C = [[40.4, 42.4], [55.6, 42.4], [55.6, 57.6], [40.4, 57.6]], wire = new THREE.LineBasicMaterial({ color: 0x222222 });
    const B = pile(), spots = [], ball = new THREE.SphereGeometry(0.07, 7, 6);
    C.forEach((p, i) => {
      const q = C[(i + 1) % 4], line = [];
      for (let t = 0; t <= 20; t++) {
        const u = t / 20, x = p[0] + (q[0] - p[0]) * u, z = p[1] + (q[1] - p[1]) * u, y = 3.9 - Math.sin(u * Math.PI) * 0.7;
        line.push(new THREE.Vector3(x, y, z));
        if (t % 2) { B.add(ball, x, y - 0.08, z); spots.push([x, y - 0.08, z]); }
      }
      scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(line), wire));
    });
    show(B);
    const h = new THREE.Points(dots(spots), festoonM);
    h.matrixAutoUpdate = false;
    h.renderOrder = 4;
    scene.add(h);
  }

  // ---- things already lying where a pavement now runs come up on top of it ----
  const lift = (x, z) => (kindAt(x, z) >= 2 || ROUNDABOUT.part(x, z) === 'island' ? TOP : 0);
  for (const p of points) if (p.mesh && p.mesh.position.y < 0.05) p.mesh.position.y += lift(p.x, p.z);

  const dark = new THREE.Color(0xf4ecd2), warm = new THREE.Color(0xffe2a0);
  return {
    paveM, rowM, kerbM, pave, lamps, benches, kindAt, lift, ways, lots, isLot, TOP,
    glow: glowTex,
    setDead(list) { dead = new Set(list); relight(); },
    night(n) {
      if (Math.abs(n - amount) < 0.004) return;
      amount = n;
      bulbM.color.copy(dark).lerp(warm, n);
      poolM.opacity = n * 0.5;
      haloM.opacity = festoonM.opacity = n * 0.8;
      pools.visible = haloes.visible = n > 0.01;
      for (const o of nightly) o.visible = n > 0.01;
    },
    carryLight, hang,
  };
})();
function paveLift(x, z) { return STREET.lift(x, z); }
