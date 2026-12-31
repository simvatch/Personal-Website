// park.js — how the sports park looks: every building and field in it but the lake.
// The game's own shapes, laid out in sports.js, are hidden and these stand in the same
// places. Pieces that are new here (floodlights, dugouts, court fences, the stand and so
// on) are made solid with solid(). Goals, nets, hurdles, jumps, targets, flags and the
// like come from models.js.
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

(() => {
  const PI = Math.PI;
  const { M, C, wood, metal, glow, B, Bn, Cy, Sp, La, To, Tube, add, grp, scatter, flowers, uvw, sheet, R } = HOMES;
  const { noise, fbm, cells, step } = KIT;
  HOMES.seed(2027);

  // ==================== the palette ====================
  const oak = wood(0x8a6038), oakD = wood(0x553a24), larch = M('boards', 0xb98550, 0x8c5c34), cream = C(0xf0e6cc, .5), sage = C(0x5d7f68, .5);
  const plinth = M('stone', 0x9c917d, 0xc6baa0), cap = M('plaster', 0xcfc4aa, 0xa89c88), clayTile = M('pantile', 0xb4553a, 0xd08a62), copper = C(0x6fa392, .45), copperD = C(0x4f7f72, .45);
  const iron = C(0x2c3336, .45), chrome = metal(0xd4dbe0, .2), brass = metal(0xd2a040, .3), white = C(0xf6f3ea, .4), straw = [0xd8b45c, 0xc79c44, 0xe6cb80, 0xb98a38];
  const brick = M('brick', 0xb0644a, 0xd8c8b0), render = M('plaster', 0xfff4dc, 0xf4e2c0), lampM = C(0xffd890, .5, { emissive: 0xffcf80, night: 1 });

  // ==================== clearing the old shapes away ====================
  const near = (o, x, z, r = .6) => Math.hypot(o.position.x - x, o.position.z - z) < r;
  const inBox = (o, x0, x1, z0, z1) => o.position.x > x0 && o.position.x < x1 && o.position.z > z0 && o.position.z < z1;
  const flat = new Set([sp.turf, sp.turfDk, sp.clay, sp.track, sp.sand, sp.tile, sp.poolW, sp.green]);
  const SIGNS = [[HTRACK.x, HTRACK.z + HTRACK.rz + 4], [ATH.x, ATH.z - ATH.rz - 5], [PITCH.x, PITCH.z - PITCH.hd - 6], [182, 66], [ARCHERY.x - 3, ARCHERY.z], [98, 68]];
  const door = doors.find(d => d.x === POOL.x - POOL.hw && d.z === POOL.z - 1.5);
  for (const o of [...scene.children]) {
    if (o.isMesh) {
      if (flat.has(o.material) || (o.material === sp.line && !inBox(o, 208, 218, -45, -5)) || (o.material === sp.white && inBox(o, 88, 142, -108, -68))) o.visible = false;
      if (o.material === mat.path && [[STABLE.x, STABLE.z + 8], [POOL.x - POOL.hw - 5, POOL.z], [BOOTH.x, BOOTH.z]].some(p => near(o, ...p))) o.visible = false;
      if (near(o, POOL.x - POOL.hw - .4, POOL.z, .1)) o.visible = false;
    } else if (o.isGroup) {
      if (near(o, STABLE.x, STABLE.z, .01) || near(o, BOOTH.x, BOOTH.z, .01) || near(o, 92, 6.5, .01) || near(o, 214.6, -7, .01) || SIGNS.some(p => near(o, ...p, .01))) o.visible = false;
      if (near(o, POOL.x, POOL.z, .01)) for (const c of o.children) if (c !== door.pivot && !c.isLight) c.visible = false;
    }
  }
  // the tufts of grass keep off anything standing here, seen or not
  const noTufts = (x, z, w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), mat.path); m.position.set(x, .01, z); m.visible = false; scene.add(m); };

  const put = (root, room, shadow = true) => {
    const v = new THREE.Vector3();
    root.updateMatrixWorld(true);
    const o = root.children.find(c => c.isMesh || c.children.length) || root, m = HOMES.meshLater(v.setFromMatrixPosition(o.matrixWorld).toArray().filter((_, i) => i !== 1), [() => HOMES.bake(root, room)], shadow);
    scene.add(m);
    return m;
  };
  const at = (x, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; return g; };

  // Something of the group g to bump into: middle and half sizes as g sees them, and how high
  const solid = (g, x, z, hx, hz, top = 1e9) => {
    const c = Math.round(Math.cos(g.rotation.y)), s = Math.round(Math.sin(g.rotation.y));
    addObstacle(g.position.x + x * c + z * s, g.position.z - x * s + z * c, s ? hz : hx, s ? hx : hz, 0, top);
  };
  // what is mirrored in the water and the glass: the sky, which takes a while to paint
  const mirrors = (m, x, z) => LATER.add([x, z], () => {
    m.envMap = KIT.sky(renderer); m.needsUpdate = true;
    const was = m.visible; m.visible = false;
    LATER.show(new THREE.Mesh(HOMES.EMPTY, m), () => { m.visible = was; });
  });
  const far = [];          // small things put away out of sight: { m, x, z, reach: metres at each graphics level }

  // ==================== ground: painted by the metre, straight from the shader ====================
  const DETAIL = {        // [metres across, bump, (u, v) => [shade, height]]
    grass:  [1.6, 2.6, (u, v) => { const a = noise(u, v, 120, 34, 1), b = noise(u, v, 40, 128, 2), c = fbm(u, v, 9, 3); return [.5 + .34 * a + .34 * b + .26 * c, (a + b) * .5]; }],
    clay:   [1.8, 1.5, (u, v) => { const f = fbm(u, v, 10, 2, 5), g = noise(u, v, 200, 200, 5); return [.82 + .2 * f + .16 * (g - .5), f * .6 + g * .4]; }],
    rubber: [.7, 2.2, (u, v) => { const [a, b] = cells(u, v, 52, 3), f = fbm(u, v, 14, 6); return [.72 + .32 * step(0, .5, b - a) * (.7 + .6 * f), step(0, .4, b - a)]; }],
    sand:   [1.5, 2.2, (u, v) => { const f = fbm(u, v, 7, 4, 5), g = noise(u, v, 220, 220, 8); return [.78 + .24 * f + .2 * (g - .5), f + g * .35]; }],
    cobble: [2.2, 5, (u, v) => { const [a, b] = cells(u, v, 17, 7), e = step(.03, .22, b - a), f = fbm(u, v, 24, 2); return [.52 + e * (.24 + .26 * f) + .16 * fbm(u, v, 5, 9), e * (1 - a * .6) + f * .15]; }],
    mosaic: [1, 2, (u, v) => { const f = t => Math.min(t * 10 % 1, 1 - t * 10 % 1), e = step(.03, .1, Math.min(f(u), f(v))); return [.7 + e * (.2 + .16 * noise(u, v, 10, 10, 4)), e]; }],
  };
  // colour and bumps from one function (as in kit.js, which keeps its own to itself)
  function bake(n, fn, strength) {
    const mk = () => { const cv = Object.assign(document.createElement('canvas'), { width: n, height: n }), x = cv.getContext('2d'); return [cv, x, x.createImageData(n, n)]; }, [c1, x1, A] = mk(), [c2, x2, N] = mk(), H = new Float32Array(n * n);
    // plain to begin with; painted once the game is running (see later.js)
    let sum = 0; for (let i = 0; i < 64; i++) sum += Math.min(1, fn((i % 8 + .5) / 8, (Math.floor(i / 8) + .37) / 8)[0]) * 255 / 64;
    x1.fillStyle = `rgb(${sum | 0},${sum | 0},${sum | 0})`; x2.fillStyle = 'rgb(128,128,255)'; x1.fillRect(0, 0, n, n); x2.fillRect(0, 0, n, n);
    const paint = function* () {
    for (let i = 0; i < n * n; i++) { if (i % 2048 === 2047) yield; const [c, h] = fn((i % n + .5) / n, (Math.floor(i / n) + .5) / n); A.data[i * 4] = A.data[i * 4 + 1] = A.data[i * 4 + 2] = Math.min(1, c) * 255; A.data[i * 4 + 3] = N.data[i * 4 + 3] = 255; H[i] = h; }
    const at = (x, y) => H[(y + n) % n * n + (x + n) % n];
    for (let y = 0, i = 0; y < n; y++) { if (y % 32 === 31) yield; for (let x = 0; x < n; x++, i += 4) { const dx = (at(x - 1, y) - at(x + 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength, l = Math.hypot(dx, dy, 1); N.data[i] = (dx / l * .5 + .5) * 255; N.data[i + 1] = (dy / l * .5 + .5) * 255; N.data[i + 2] = (1 / l * .5 + .5) * 255; } }
    x1.putImageData(A, 0, 0); x2.putImageData(N, 0, 0);
    map.needsUpdate = normalMap.needsUpdate = true;
    };
    const tex = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }, map = tex(c1, true), normalMap = tex(c2);
    LATER.add([PITCH.x, PITCH.z], paint);
    return { map, normalMap };
  }
  const sets = {};
  function detail(k) {
    if (sets[k]) return sets[k];
    const [size, bump, fn] = DETAIL[k];
    let sum = 0;
    for (let i = 0; i < 900; i++) sum += Math.pow(Math.min(1, fn((i % 30 + .5) / 30, (Math.floor(i / 30) + .37) / 30)[0]), 2.2);
    return sets[k] = { size, mean: sum / 900, set: bake(512, fn, bump) };
  }
  // random dots that the turf's patches are read from: far quicker than working them out at every point
  const dots = new THREE.DataTexture(Uint8Array.from({ length: 256 * 256 }, (_, i) => { const v = Math.sin(i * 12.9898 + (i >> 8) * 78.233) * 43758.5453; return (v - Math.floor(v)) * 256; }), 256, 256, THREE.RedFormat);
  dots.wrapS = dots.wrapT = THREE.RepeatWrapping; dots.minFilter = dots.magFilter = THREE.LinearFilter; dots.needsUpdate = true;
  const ALL = { uDots: { value: dots }, uNight: { value: 0 }, uTime: { value: 0 }, uLite: { value: 0 } };   // uLite: less fine detail, for the two lower graphics levels
  const col = h => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
  const f = n => n.toFixed(4);
  const GLSL = `
varying vec2 vG; uniform sampler2D uDots; uniform float uNight, uTime, uLite; float gBump, gFlood;
float hs(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float ns(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return texture2D(uDots, (i + f + 0.5) / 256.0).r; }
float fb(vec2 p) { if (uLite > 0.5) return ns(p) * 0.8 + 0.1; return ns(p) * 0.5 + ns(p * 2.1 + 7.0) * 0.3 + ns(p * 4.3 + 3.0) * 0.2; }
float ln(float d, float w) { float a = max(fwidth(d), 0.0001); return (1.0 - smoothstep(w - a, w + a, abs(d))) * min(1.0, w * 2.0 / a + 0.35); }
float within(float d) { float a = max(fwidth(d), 0.0001); return 1.0 - smoothstep(-a, a, d); }
float bx(vec2 p, vec2 h) { vec2 q = abs(p) - h; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
float ell(vec2 p, vec2 r) { return (length(p / r) - 1.0) * min(r.x, r.y); }
float off(vec2 p, vec2 r) { float f = 0.0; for (int i = 0; i < 6; i++) { vec2 q = r + f; float g = dot(p / q, p / q) - 1.0; f += clamp(g / (2.0 * dot(p * p / (q * q * q), vec2(1.0))), -6.0, 6.0); f = max(f, 1.0 - min(r.x, r.y)); } return f; }
float bands(float x) { float a = max(fwidth(x), 0.03), t = abs(fract(x) - 0.5) - 0.25; return smoothstep(-a, a, t); }
`;
  // code sets: c the colour, a how solid it is, gBump, gFlood; p is the place in metres, lum the fine detail
  function ground(kind, code, o = {}) {
    const d = detail(kind), m = new THREE.MeshStandardMaterial({ map: d.set.map, normalMap: d.set.normalMap, roughness: o.rough ?? .95, transparent: !!o.soft, polygonOffset: true, polygonOffsetFactor: -(o.up ?? 2), polygonOffsetUnits: -(o.up ?? 2) * 4 });
    m.userData.nature = true;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, ALL, o.uniforms);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;').replace('#include <project_vertex>', '#include <project_vertex>\nvG = (modelMatrix * vec4(transformed, 1.0)).xz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL + (o.fns || ''))
        .replace('#include <map_fragment>', `
          float lum = texture2D(map, vMapUv).g / ${f(d.mean)}; lum = mix(lum, 1.0, smoothstep(25.0, 90.0, length(vViewPosition)) * 0.8);
          vec2 p = vG; vec3 c = vec3(0.5); float a = 1.0; gBump = 1.0; gFlood = 0.0;
          ${code}
          diffuseColor.rgb = c; diffuseColor.a = a;`)
        .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale * gBump;'))
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.95, 0.82) * gFlood;');
    };
    const id = 'park' + (ground.n = (ground.n || 0) + 1);
    m.customProgramCacheKey = () => id;
    m.userData.size = d.size;
    return m;
  }
  function lay(m, x0, x1, z0, z1, y = .022, cell = 0, h = null, keep = null) {
    const o = new THREE.Mesh(HOMES.EMPTY, m);
    LATER.add([(x0 + x1) / 2, (z0 + z1) / 2], () => { const g = turf(m, x0, x1, z0, z1, y, cell, h, keep); LATER.show(o, () => { o.geometry = g; }); });
    o.receiveShadow = true; o.userData.nature = true;
    scene.add(o);
    return o;
  }
  function turf(m, x0, x1, z0, z1, y, cell, h, keep) {
    const nx = cell ? Math.ceil((x1 - x0) / cell) : 1, nz = cell ? Math.ceil((z1 - z0) / cell) : 1, P = [], U = [], I = [], s = m.userData.size;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz; P.push(x, y + (h ? h(x, z) : 0), z); U.push(x / s, -z / s); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; if (keep && !keep(P[a * 3], P[a * 3 + 2])) continue; I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    return g;
  }
  const lawnA = col(0x4c8534), lawnB = col(0x6fa648), chalk = col(0xf4f2e8);
  const grassy = (a = lawnA, b = lawnB) => `c = mix(${a}, ${b}, sw) * lum * (0.84 + 0.32 * fb(p * 0.16)); c = mix(c, c * vec3(1.22, 1.06, 0.7), smoothstep(0.62, 0.85, ns(p * 0.42 + 9.0)) * 0.35);`;

  // ==================== signs ====================
  const boards = {};
  function board(text, colour, w = 1024, h = 224) {
    if (boards[text]) return boards[text];
    const cv = Object.assign(document.createElement('canvas'), { width: w, height: h }), c = cv.getContext('2d');
    c.fillStyle = colour; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},${.02 + (i * 37 % 10) * .003})`; c.fillRect(0, i * 97 % h, w, 1 + i % 3); }
    c.strokeStyle = '#e4b958'; c.lineWidth = 8; c.strokeRect(18, 18, w - 36, h - 36); c.lineWidth = 2; c.strokeRect(31, 31, w - 62, h - 62);
    c.font = `bold ${h * .47 | 0}px Georgia, serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = 'rgba(0,0,0,.45)'; c.fillText(text, w / 2 + 4, h / 2 + 9, w - 110); c.fillStyle = '#fbf0cf'; c.fillText(text, w / 2, h / 2 + 5, w - 110);
    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const m = new THREE.MeshStandardMaterial({ map, roughness: .5, emissive: 0xffe0a0, emissiveMap: map, emissiveIntensity: 0 });
    lit.push(m);
    return boards[text] = m;
  }
  const lit = [];
  const face = (g, m, w, h, x, y, z, ry = 0) => { g.updateMatrixWorld(true); const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z).applyMatrix4(g.matrixWorld); o.rotation.y = g.rotation.y + ry; o.userData.nature = true; scene.add(o); return o; };
  // a painted board between two oak posts, under a little tiled roof; no flowers under it where the ground is paved
  function sign(text, colour, x, z, ry = 0, w = 3.2, y = 2.5, paved = false) {
    const g = at(x, z, ry), h = w * .22;
    for (const s of [-1, 1]) {
      B(g, .17, y + h * .75, .17, oak, s * (w / 2 + .12), (y + h * .75) / 2, 0);
      B(g, .42, .34, .42, plinth, s * (w / 2 + .12), .17, 0); B(g, .5, .07, .5, cap, s * (w / 2 + .12), .37, 0);
      B(g, .09, .6, .09, oak, s * (w / 2 - .1), y - h * .5 - .28, 0, 0, 0, -s * .7);
      B(g, w + .9, .07, .52, clayTile, 0, y + h * .75 + .13, s * .2, 0, s * .55);
    }
    for (const s of [-1, 1]) solid(g, s * (w / 2 + .12), 0, .2, .2);
    B(g, w + .5, .13, .14, oakD, 0, y + h * .75, 0); Cy(g, .06, .06, w + .9, clayTile, 0, y + h * .75 + .26, 0, 0, PI / 2);
    B(g, w + .1, h + .1, .1, oakD, 0, y, 0);
    if (!paved) flowers(g, 46, 0, .16, 0, w / 2 - .2, .1, .22, [0xe05a4a, 0xf0c44a, 0xf6f0e4, 0xc86ab0], .06);
    if (!paved) scatter(g, 120, o => { o.position.set(R(-w / 2 + .1, w / 2 - .1), R(.02, .16), R(-.25, .25)); o.rotation.set(R(-.6, .6), R(6), R(-.5, .5)); o.scale.setScalar(.09); }, [0x4e7f35, 0x6a9c48]);
    put(g);
    for (const s of [0, 1]) face(g, board(text, colour), w, h, 0, y, s ? -.06 : .06, s * PI);
  }
  sign('RACECOURSE', '#1f5a3c', ...SIGNS[0]); sign('ATHLETICS', '#a43f2a', ...SIGNS[1]); sign('FOOTBALL', '#2f5f2c', ...SIGNS[2]);
  sign('TENNIS', '#b4582f', ...SIGNS[3]); sign('ARCHERY', '#24508c', ...SIGNS[4], -PI / 2); sign('GOLF LINKS', '#1d6a52', ...SIGNS[5], 0, 3.2, 2.5, true);
  sign('SPORTS PARK', '#1f4f74', 92, 6.5, -PI / 2, 3.6, 2.9, true); sign('CAR PARK', '#3c4652', 214.6, -7, PI, 2.2, 2.6, true);

  // ==================== floodlights ====================
  function mast(x, z, ry, h = 11) {
    const g = at(x, z, ry);
    B(g, .8, .3, .8, cap, 0, .15, 0); Cy(g, .09, .17, h, C(0x4c5f58, .4), 0, h / 2, 0); B(g, 2.6, .12, .12, iron, 0, h, 0); B(g, 2.6, .12, .12, iron, 0, h - .75, 0);
    for (const y of [h, h - .75]) for (const lx of [-.95, 0, .95]) { const l = grp(g, lx, y, .2); l.rotation.x = .5; B(l, .74, .56, .2, iron); B(l, .62, .44, .03, C(0xfff6dc, .2, { emissive: 0xfff0c8, night: 1 }), 0, 0, .11); }
    for (let y = 1.6; y < h - 1.5; y += .45) B(g, .3, .03, .03, chrome, 0, y, -.14);
    put(g); solid(g, 0, 0, .4, .4);
  }
  const { x: PX, z: PZ, hw: PW, hd: PD } = PITCH;
  for (const [x, z] of [[PX - 16, PZ - PD - 2.2], [PX + 16, PZ - PD - 2.2], [PX - 16, PZ + PD + 2.2], [PX + 16, PZ + PD + 2.2]]) mast(x, z, z < PZ ? 0 : PI);
  mast(180.5, 68.6, 0, 9); mast(183.5, 99.4, PI, 9);

  // ==================== football ====================
  lay(ground('grass', `
    vec2 q = p - vec2(${f(PX)}, ${f(PZ)}); float e = bx(q, vec2(${f(PW + 2.6)}, ${f(PD + 2.6)})) + (ns(p * 1.7) - 0.5) * 0.7; a = 1.0 - smoothstep(-0.3, 0.35, e); if (a < 0.01) discard;
    float inn = within(bx(q, vec2(${f(PW)}, ${f(PD)}))), sw = mix(0.35, bands(q.x / 10.0 + 0.25) * 0.75 + bands(q.y / 8.0 + 0.25) * 0.25, inn); ${grassy()}
    vec2 m = vec2(abs(abs(q.x) - ${f(PW - 1.6)}), q.y); float worn = smoothstep(1.0, 0.15, length(m / vec2(3.2, 4.6)) + (fb(p * 1.3) - 0.5) * 1.1);
    worn = max(worn, 0.55 * smoothstep(1.0, 0.2, length(q / vec2(2.6, 2.6)) + (fb(p * 1.5) - 0.5) * 1.2)); worn = max(worn, 0.5 * smoothstep(0.9, 0.0, abs(q.y - ${f(PD + 0.9)}) + (fb(p * 1.1) - 0.45) * 2.0) * step(abs(q.x), 14.0));
    c = mix(c, ${col(0x9a8150)} * lum, worn * 0.72); gBump = 1.0 + worn;
    float l = ln(bx(q, vec2(${f(PW)}, ${f(PD)})), 0.075); l = max(l, ln(q.x, 0.075) * step(abs(q.y), ${f(PD)}));
    l = max(l, ln(length(q) - 7.0, 0.075)); l = max(l, within(length(q) - 0.2));
    vec2 k = vec2(${f(PW)} - abs(q.x), q.y); l = max(l, ln(bx(k - vec2(7.0, 0.0), vec2(7.0, 12.0)), 0.075)); l = max(l, ln(bx(k - vec2(2.5, 0.0), vec2(2.5, 5.5)), 0.075));
    l = max(l, within(length(k - vec2(9.5, 0.0)) - 0.17)); l = max(l, ln(length(k - vec2(9.5, 0.0)) - 6.2, 0.075) * step(14.0, k.x));
    l = max(l, ln(length(vec2(k.x, ${f(PD)} - abs(q.y))) - 1.0, 0.075) * inn);
    c = mix(c, ${chalk} * (0.82 + 0.18 * lum), l * (0.8 + 0.2 * ns(p * 9.0)) * 0.95);
    gFlood = uNight * 0.34 * smoothstep(1.35, 0.2, length(q / vec2(30.0, 22.0)));`, { soft: 1 }), PX - PW - 3.2, PX + PW + 3.2, PZ - PD - 3.2, PZ + PD + 3.2);
  for (const [dx, team] of [[-9, 0xb0342c], [9, 0x2c5a9c]]) {             // the dugouts, home and away
    const g = at(PX + dx, PZ + PD + 2.6, PI), t = C(team, .45), W = 5.4;
    B(g, W + .3, .1, 1.7, cap, 0, .05, 0); B(g, W, 1.0, .1, t, 0, .6, -.7); B(g, W, .1, .14, white, 0, 1.12, -.7);
    for (const s of [-1, 1]) { B(g, .1, .95, 1.4, t, s * W / 2, .57, 0); B(g, .08, 2.0, .08, white, s * W / 2, 1.05, .675); B(g, .08, 2.15, .08, white, s * W / 2, 1.1, -.7); }
    for (let i = 0; i < 6; i++) { const a0 = i / 6 * 1.35, a1 = (i + 1) / 6 * 1.35, r = 1.5, y0 = 1.15 + Math.sin(a0) * 1.0, y1 = 1.15 + Math.sin(a1) * 1.0, z0 = .8 - Math.cos(a0) * r, z1 = .8 - Math.cos(a1) * r; B(g, W + .24, .05, Math.hypot(y1 - y0, z1 - z0) + .03, i % 2 ? t : white, 0, (y0 + y1) / 2, (z0 + z1) / 2, 0, -Math.atan2(y1 - y0, z1 - z0)); }
    B(g, W - .3, .07, .42, oak, 0, .52, -.32); B(g, W - .3, .34, .06, oak, 0, .86, -.56, 0, -.12);
    for (const x of [-2, 0, 2]) B(g, .08, .42, .36, iron, x, .3, -.32);
    for (let i = 0; i < 4; i++) { Cy(g, .035, .035, .2, C(i % 2 ? 0x4aa0d8 : 0xf0f0ec, .3), 1.6 + i * .1, .66, -.24); }
    put(g); solid(g, 0, -.7, W / 2 + .1, .1, 2.3); for (const s of [-1, 1]) solid(g, s * W / 2, 0, .1, .75, 2.3); solid(g, 0, -.3, W / 2, .25, .55);
  }

  // ==================== tennis ====================
  const courtGreen = col(0x3f6e4c), clayC = col(0xc06a3e);
  for (const [cx, cz] of TENNIS) {
    lay(ground('clay', `
      vec2 q = p - vec2(${f(cx)}, ${f(cz)}); float r = length(q - vec2(3.0, 0.0));
      c = ${clayC} * lum * (0.86 + 0.28 * fb(p * 0.3)); c *= 0.965 + 0.06 * sin(r * 5.2 + ns(p * 0.8) * 2.0);
      float wear = smoothstep(1.0, 0.1, length((vec2(q.x, abs(q.y) - 12.6)) / vec2(5.2, 1.7)) + (fb(p * 1.4) - 0.5) * 0.9); c = mix(c, ${col(0xdb9a6a)} * lum, wear * 0.55);
      float skid = smoothstep(0.93, 1.0, ns(vec2(q.x * 0.9, q.y * 7.0) + 31.0)) * smoothstep(4.0, 1.0, abs(abs(q.y) - 12.0)); c *= 1.0 - 0.2 * skid;
      float out_ = 1.0 - within(bx(q, vec2(8.6, 15.6))); c = mix(c, ${courtGreen} * lum * (0.9 + 0.2 * fb(p * 0.5)), out_);
      float l = ln(bx(q, vec2(5.5, 12.0)), 0.06); float side = abs(q.x) - 4.1; l = max(l, ln(side, 0.05) * step(abs(q.y), 12.0));
      l = max(l, ln(abs(q.y) - 6.0, 0.05) * step(abs(q.x), 4.1)); l = max(l, ln(q.x, 0.05) * step(abs(q.y), 6.0)); l = max(l, ln(q.x, 0.05) * step(11.75, abs(q.y)) * step(abs(q.y), 12.0));
      c = mix(c, ${chalk} * (0.85 + 0.15 * lum), l * (0.78 + 0.22 * ns(p * 7.0)) * 0.96); gBump = 1.0 - l * 0.5;
      gFlood = uNight * 0.32 * smoothstep(1.5, 0.3, length(q / vec2(13.0, 20.0)));`, { up: 3 }), cx - 10, cx + 10, cz - 17, cz + 17, .024);
    const g = at(cx, cz);
    for (const s of [-1, 1]) { B(g, .16, .1, 34.3, M('brick', 0xa85c42, 0xcdbb9f), s * 10.05, .05, 0); B(g, 20.2, .1, .16, M('brick', 0xa85c42, 0xcdbb9f), 0, .05, s * 17.05); }
    for (const s of [-1, 1]) {                                          // a screened fence behind each baseline, open at the inner corner
      const inner = cx < 182 ? 1 : -1, x0 = inner > 0 ? -9.9 : -6.9, n = 6;
      solid(g, x0 + 8.4, s * 16.8, 8.45, .08, 3.1);
      for (let i = 0; i <= n; i++) { Cy(g, .045, .045, 3.1, C(0x2f5a44, .4), x0 + i * 2.8, 1.55, s * 16.8); Sp(g, .07, C(0x2f5a44, .4), x0 + i * 2.8, 3.12, s * 16.8); }
      for (const y of [.12, 2.1, 3.05]) B(g, 16.8, .05, .05, C(0x2f5a44, .4), x0 + 8.4, y, s * 16.8);
      for (let i = 0; i < n; i++) { const p = B(g, 2.66, 1.86, .02, M('weave', 0x3c7355, 0x2f5f46), x0 + 1.4 + i * 2.8, 1.1, s * 16.76); for (const yy of [.25, 1.95]) for (const a of [-1.25, 1.25]) To(g, .035, .01, brass, x0 + 1.4 + i * 2.8 + a, yy, s * 16.7); }
    }
    { // the umpire's chair
      const u = grp(g, -7.3, 0, 0, PI / 2), w = C(0x2f5a44, .4); solid(g, -7.2, 0, .5, .45, 3);
      for (const sx of [-1, 1]) { B(u, .07, 2.05, .07, white, sx * .34, 1.0, -.3, 0, -.1); B(u, .07, 2.05, .07, white, sx * .34, 1.0, .38, 0, .16); B(u, .06, .06, .62, oak, sx * .34, 2.2, .06); B(u, .05, .3, .05, white, sx * .34, 2.05, .32); }
      for (let i = 0; i < 6; i++) B(u, .66, .045, .16, oak, 0, .28 + i * .28, .55 - i * .055);
      B(u, .74, .06, .62, oak, 0, 1.92, .04); B(u, .74, .62, .05, oak, 0, 2.3, -.25, 0, -.12);
      Cy(u, .025, .025, 1.5, white, .34, 2.9, -.32); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; B(u, .52, .03, .72, i % 2 ? C(0xf4efe0) : w, .1 + Math.sin(a) * .42, 3.52, .02 + Math.cos(a) * .42, a, .28); } Sp(u, .05, brass, .1, 3.68, .02);
    }
    for (const s of [-1, 1]) { const b = grp(g, -7.6, 0, s * 3.2, PI / 2); solid(g, -7.65, s * 3.2, .25, .85, .5); for (let i = 0; i < 3; i++) B(b, 1.7, .045, .12, oak, 0, .46, -.15 + i * .14); for (let i = 0; i < 2; i++) B(b, 1.7, .1, .035, oak, 0, .66 + i * .16, -.24, 0, -.14); for (const x of [-.7, .7]) { B(b, .05, .45, .4, iron, x, .23, -.02); B(b, .05, .5, .04, iron, x, .68, -.27, 0, -.14); } }
    put(g);
  }
  // between the courts: a gravel walk and a hedge at the far end
  lay(ground('sand', `c = ${col(0xcdb88c)} * lum * (0.85 + 0.3 * fb(p * 0.6)); a = 1.0 - smoothstep(-0.2, 0.25, bx(p - vec2(182.0, 83.6), vec2(1.7, 17.0)) + (ns(p * 2.0) - 0.5) * 0.5);`, { soft: 1 }), 179.9, 184.1, 66, 101.5, .02);

  // ==================== athletics ====================
  const { x: AX, z: AZ, rx: ARX, rz: ARZ, w: AW } = ATH, LJ = LONGJUMP;
  const J = LJ.pit, Ap = LJ.apron, [jx] = LJ.board;
  lay(ground('grass', `
    vec2 q = p - vec2(${f(AX)}, ${f(AZ)}); float e = off(q, vec2(${f(ARX)}, ${f(ARZ)})); if (e > ${f(-AW / 2)}) discard;
    float sw = bands((q.x + q.y) / 7.0); ${grassy()}`, { up: 2 }), AX - 19, AX + 19, AZ - 12, AZ + 12, .02);
  lay(ground('rubber', `
    vec2 q = p - vec2(${f(AX)}, ${f(AZ)}); float e = off(q, vec2(${f(ARX)}, ${f(ARZ)})), h = ${f(AW / 2)}; bool run = p.x > ${f(Ap.x0)} && p.x < ${f(jx)} && p.y > ${f(Ap.z0)} && p.y < ${f(Ap.z1)};
    if (!run && abs(e) > h + 0.12) discard;
    float lane = (e + h) / ${f(AW / ATH.lanes)}, ang = atan(q.y / (${f(ARZ)} + e), q.x / (${f(ARX)} + e)), s = (ang + 1.5708) * 18.5;
    c = mix(${col(0xb84a34)}, ${col(0xa63d2b)}, run ? 0.5 : step(0.5, fract(floor(lane) * 0.5))) * lum * (0.86 + 0.28 * fb(p * 0.35));
    float l = 0.0;
    if (run) { l = ln(fract((p.y - ${f(Ap.z0)}) / 2.25 + 0.5) - 0.5, 0.022) ; c *= 1.0 - 0.18 * smoothstep(3.0, 0.0, ${f(jx)} - p.x) * fb(p * 2.0); }
    else {
      float scuff = 1.0 - abs(fract(lane) - 0.5) * 2.0; c *= 1.0 - 0.13 * scuff * fb(vec2(s * 0.5, lane * 3.0));
      l = ln((fract(lane + 0.5) - 0.5) * ${f(AW / ATH.lanes)}, 0.05); l = max(l, within(abs(e) - h) * 0.0);
      l = max(l, ln(s, 0.07)); float chk = step(0.5, fract(s * 1.4286)) == step(0.5, fract(e * 1.4286)) ? 1.0 : 0.12; if (s > 0.35 && s < 1.05) { c = mix(c, vec3(chk) * 0.85, 0.95); }
      for (int i = 1; i < 5; i++) l = max(l, ln(s - float(i) * 9.0 - 6.0, 0.05) * step(abs(fract(lane) - 0.5), 0.12));
    }
    c = mix(c, ${chalk}, l * (0.86 + 0.14 * ns(p * 8.0))); gBump = 1.0 - 0.5 * l;`, { up: 4, rough: .85 }), AX - ARX - 4, AX + ARX + 4, AZ - ARZ - 4, AZ + ARZ + 4, .026);
  const oval = (o, e, n = 120) => Array.from({ length: n }, (_, i) => { const a = i / n * PI * 2; return [o.x + Math.cos(a) * (o.rx + e), o.z + Math.sin(a) * (o.rz + e), a]; });
  const loop = (pts, y, r, m, sides = 6) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, y, z)), true), pts.length, r, sides, true); const G = new THREE.Group(); add(G, g, m); return G; };
  put(loop(oval(ATH, -AW / 2 - .05), .05, .055, chrome)); put(loop(oval(ATH, AW / 2 + .16), .02, .09, cap));
  { // painted lane numbers, just short of the start
    const cv = Object.assign(document.createElement('canvas'), { width: 640, height: 128 }), c = cv.getContext('2d');
    c.font = 'bold 118px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#f6f4ea';
    for (let i = 0; i < 5; i++) c.fillText(i + 1, 64 + i * 128, 68);
    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const m = new THREE.MeshStandardMaterial({ map, transparent: true, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -30, depthWrite: false });
    for (let i = 0; i < 5; i++) { const g = new THREE.PlaneGeometry(1, 1.25), u = g.attributes.uv; for (let k = 0; k < 4; k++) u.setX(k, (i + u.getX(k)) / 5); g.rotateX(-PI / 2).rotateY(-PI / 2); const o = new THREE.Mesh(g, m); o.position.set(AX - 1.1, .03, AZ - ARZ + AW / 2 - (i + .5) * AW / 5); o.receiveShadow = true; o.userData.nature = true; scene.add(o); }
  }
  { // the long jump: a kerbed pit of raked sand, with the board let into the runway
    const hSand = (x, z) => .035 + .03 * Math.sin(z * 9 + Math.sin(x * 1.3) * .6) * .5 + .03 * KIT.noise3(x * .9, 1, z * .9) - .05 * [[3.2, 1.2], [5.1, -2.3], [6.4, 3.5], [4.2, 5]].reduce((s, [a, b]) => s + Math.exp(-((x - jx - a) ** 2 * 2.4 + (z - AZ - b) ** 2 * 5)), 0);
    lay(ground('sand', `c = mix(${col(0xe3cd96)}, ${col(0xc9ab6c)}, fb(p * 0.8) * 0.8) * lum; c *= 0.93 + 0.09 * sin(p.y * 9.0 + sin(p.x * 1.3) * 0.6);`, { up: 5 }), J.x0, J.x1, J.z0, J.z1, .02, .16, hSand);
    const g = at((J.x0 + J.x1) / 2, (J.z0 + J.z1) / 2), w = J.x1 - J.x0, d = J.z1 - J.z0;
    for (const s of [-1, 1]) B(g, w + .3, .12, .15, C(0xf0ece0), 0, .05, s * (d / 2 + .07)); B(g, .15, .12, d, C(0xf0ece0), w / 2 + .07, .05, 0);
    B(g, .3, .05, d, white, -w / 2 - .5, .015, 0); B(g, .12, .055, d, C(0x3f9a60), -w / 2 - .28, .015, 0);
    B(g, w, .26, .04, C(0x24465e), 0, .3, d / 2 + .3); for (let i = 0; i <= w; i++) { B(g, .03, i % 5 ? .1 : .2, .02, white, -w / 2 + i, .3, d / 2 + .27); } for (const x of [-6, 0, 6]) B(g, .06, .3, .06, iron, x, .15, d / 2 + .33);
    const rk = grp(g, w / 2 + .5, .06, -3, .3); Cy(rk, .018, .018, 1.7, oak, 0, .02, 0, PI / 2); B(rk, .7, .03, .05, iron, 0, .02, .85); for (let i = 0; i < 10; i++) B(rk, .015, .09, .015, iron, -.32 + i * .07, .05, .85);
    put(g);
    noTufts(AX, AZ, 36, 12); noTufts(AX, AZ, 24, 21);
  }

  // ==================== racecourse ====================
  const H = HTRACK;
  lay(ground('grass', `
    vec2 q = p - vec2(${f(H.x)}, ${f(H.z)}); float e = off(q, vec2(${f(H.rx)}, ${f(H.rz)})); a = 1.0 - smoothstep(${f(H.w / 2 - .1)}, ${f(H.w / 2 + .5)}, abs(e) + (ns(p * 1.6) - 0.5) * 0.7); if (a < 0.01) discard;
    float ang = atan(q.y / (${f(H.rz)} + e), q.x / (${f(H.rx)} + e)), s = (ang + 1.5708) * 21.0, sw = bands(s / 10.99) * 0.7 + 0.3 * bands(e / 3.0 + 0.25); ${grassy(col(0x2f6e2c), col(0x559a3f))} c = mix(c, c * 0.72, smoothstep(0.55, 0.0, abs(abs(e) - 3.05)) * 0.6);
    float div = 0.0; for (int i = 0; i < 2; i++) { vec2 g = vec2(s * 0.95, e * 1.7) + float(i) * 17.3, k = floor(g), u = fract(g) - 0.5; u += (vec2(hs(k), hs(k + 5.0)) - 0.5) * 0.5; float d = length(u * vec2(1.0, 0.9)); div = max(div, step(0.5, hs(k + 2.0)) * smoothstep(0.17, 0.11, d) * smoothstep(0.02, 0.08, d + max(0.0, u.x) * 0.4)); }
    float rut = smoothstep(2.4, 0.2, abs(e + 0.9)); c = mix(c, ${col(0x7a6238)} * lum, div * 0.6 * rut); c = mix(c, ${col(0x8f9a4c)} * lum, rut * 0.22 * fb(p * 0.9)); gBump = 1.0 + div;
    c = mix(c, ${chalk}, ln(s, 0.12) * step(abs(e), 3.0) * 0.9);`, { soft: 1 }), H.x - H.rx - 4, H.x + H.rx + 4, H.z - H.rz - 4, H.z + H.rz + 4, .022);
  { // a running rail on leaning posts, all the way round
    const rail = -H.w / 2 - .6, g = new THREE.Group(), pvc = C(0xf8f6f0, .3);
    for (const [x, z, a] of oval(H, rail, 48)) { const o = grp(g, x, 0, z, -a); Tube(o, [[-.42, 0, 0], [-.4, .5, 0], [-.26, .86, 0], [0, 1.06, 0]], .045, pvc); Cy(o, .1, .12, .06, cap, -.42, .03, 0); }
    put(g); put(loop(oval(H, rail, 96), 1.1, .07, pvc, 8));
  }
  { // the winning post, inside the rail on the start line
    const g = at(H.x, H.z - H.rz + H.w / 2 + 1.5);
    Cy(g, .3, .36, .2, cap, 0, .1, 0); for (let i = 0; i < 8; i++) Cy(g, .1, .1, .5, i % 2 ? white : C(0xb8262c, .3), 0, .45 + i * .5, 0);
    Cy(g, .62, .62, .1, C(0xb8262c, .3), 0, 4.7, 0, PI / 2); Cy(g, .5, .5, .13, white, 0, 4.7, 0, PI / 2); Cy(g, .2, .2, .16, C(0xb8262c, .3), 0, 4.7, 0, PI / 2); Sp(g, .13, brass, 0, 5.42, 0); put(g); solid(g, 0, 0, .3, .3);
  }
  { // a small timber stand on the far side
    const g = at(H.x, -113.2), W = 15, trim = C(0x1f5a3c, .45);
    B(g, W, .5, 4.4, plinth, 0, .25, 0); for (let i = 0; i < 4; i++) { B(g, W - .3, .36, 1.05, M('planks', 0xa87a4c, 0x7c5632), 0, .6 + i * .36, 1.55 - i * 1.02); B(g, W - .7, .07, .4, i % 2 ? white : trim, 0, 1.12 + i * .36, 1.4 - i * 1.02); for (let x = -6.8; x <= 6.9; x += 1.7) B(g, .07, .34, .3, iron, x, .92 + i * .36, 1.4 - i * 1.02); }
    B(g, W, 3.0, .14, larch, 0, 2.0, -2.15); for (const s of [-1, 1]) B(g, .14, 2.6, 4.0, larch, s * W / 2, 1.7, -.1);
    for (let i = 0; i < 6; i++) { const x = -W / 2 + .15 + i * (W - .3) / 5; B(g, .16, 4.3, .16, white, x, 2.15, 1.95); for (const s of [-1, 1]) if (Math.abs(x + s * .4) < W / 2) B(g, .08, 1.0, .08, white, x + s * .33, 4.0, 1.95, 0, 0, s * -.75); }
    for (let i = 0; i < 30; i++) add(g, uvw(new THREE.ConeGeometry(.25, .42, 3)), white, -W / 2 + .25 + i * .5, 4.12, 2.62, 0, PI);
    B(g, W + 1.2, .12, 5.6, M('slate', 0x5c6c74, 0x7c8a90), 0, 4.55, 0, 0, .06); B(g, W + 1.3, .24, .1, trim, 0, 4.42, 2.75); Cy(g, .05, .05, 2.2, white, 0, 5.6, 0); add(g, KIT.flag(1.3, .7, .16), C(0x1f5a3c, .6, { side: THREE.DoubleSide }), .05, 6.3, 0);
    for (const s of [-1, 1]) flowers(g, 60, s * 5, .62, 2.35, 2, .08, .12, [0xe05a4a, 0xf0c44a, 0xf6f0e4], .07);
    put(g); solid(g, 0, 0, W / 2 + .1, 2.25, 4.4);
  }

  // ==================== the riding school ====================
  lay(ground('sand', `
    vec2 q = p - vec2(${f(SCHOOL.x)}, ${f(SCHOOL.z)}); float e = -bx(q, vec2(${f(SCHOOL.hw)}, ${f(SCHOOL.hd)})); if (e < 0.0) discard;
    c = mix(${col(0xd9c08a)}, ${col(0xb9985e)}, fb(p * 0.5) * 0.7) * lum; float rk = sin((abs(q.x) * 0.64 > abs(q.y) ? q.x : q.y) * 15.0 + ns(p * 0.7) * 3.0); c *= 0.96 + 0.05 * rk;
    float track = smoothstep(1.1, 0.2, abs(e - 1.7) + (ns(p * 1.1) - 0.5) * 0.8); c = mix(c, ${col(0x9a7a48)} * lum, track * 0.6);
    float div = 0.0; for (int i = 0; i < 3; i++) { vec2 g = p * (1.05 + float(i) * 0.17) + float(i) * 11.7, k = floor(g), u = fract(g) - 0.5 + (vec2(hs(k), hs(k + 5.0)) - 0.5) * 0.5; float an = hs(k + 9.0) * 6.28; u = mat2(cos(an), sin(an), -sin(an), cos(an)) * u; float d = length(u); div = max(div, step(0.62 - track * 0.35, hs(k + 2.0)) * smoothstep(0.045, 0.02, abs(d - 0.1)) * step(-0.05, u.x + 0.02)); }
    c *= 1.0 - 0.34 * div; gBump = 1.0 + div * 1.5;`), SCHOOL.x - SCHOOL.hw, SCHOOL.x + SCHOOL.hw, SCHOOL.z - SCHOOL.hd, SCHOOL.z + SCHOOL.hd, .022);
  {
    const g = at(SCHOOL.x, SCHOOL.z), { hw, hd } = SCHOOL, sl = wood(0x7a5a3a), letters = [['A', -hw + .5, -3], ['K', -11, -hd + .45], ['E', 0, -hd + .45], ['H', 11, -hd + .45], ['C', hw - .5, 0], ['M', 14, hd - .45], ['F', hw - .5, 7]];
    for (let x = -hw + 1.2; x < hw; x += 2.4) { B(g, 2.36, .2, .16, sl, x, .1, -hd + .22); if (x + SCHOOL.x > 124.5) B(g, 2.36, .2, .16, sl, x, .1, hd - .22); }
    for (let z = -hd + 1.2; z < hd; z += 2.4) { B(g, .16, .2, 2.36, sl, hw - .22, .1, z); if (z < 3) B(g, .16, .2, 2.36, sl, -hw + .22, .1, z); }
    const cv = Object.assign(document.createElement('canvas'), { width: 896, height: 128 }), c = cv.getContext('2d'); c.fillStyle = '#fbf8ee'; c.fillRect(0, 0, 896, 128); c.font = 'bold 104px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#1f4f74';
    letters.forEach(([t], i) => c.fillText(t, 64 + i * 128, 68)); const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map, roughness: .5 });
    letters.forEach(([, x, z], i) => {
      const ry = Math.abs(x) > hw - 1 ? (x < 0 ? PI / 2 : -PI / 2) : z < 0 ? 0 : PI, b = grp(g, x, 0, z, ry); solid(g, x, z, Math.sin(ry) ** 2 > .5 ? .17 : .28, Math.sin(ry) ** 2 > .5 ? .28 : .17, .75); B(b, .5, .7, .28, white, 0, .35, 0); B(b, .56, .06, .34, C(0x1f4f74), 0, .72, 0);
      flowers(b, 26, 0, .82, 0, .2, .07, .1, [0xe05a4a, 0xf0c44a, 0xf6f0e4], .06); const q = new THREE.PlaneGeometry(.42, .5), u = q.attributes.uv; for (let k = 0; k < 4; k++) u.setX(k, (i + u.getX(k)) / 7);
      const o = new THREE.Mesh(q, m); o.position.set(SCHOOL.x + x + Math.sin(ry) * .146, .36, SCHOOL.z + z + Math.cos(ry) * .146); o.rotation.y = ry; o.userData.nature = true; scene.add(o);
    });
    put(g);
  }

  // ==================== the stables ====================
  {
    const W = 24, D = 9, Hh = 3.4, g = at(STABLE.x, STABLE.z), ins = at(STABLE.x, STABLE.z), rise = 2.5, half = D / 2 + .85, slope = Math.atan2(rise, D / 2 + .1), len = half / Math.cos(slope), ridge = Hh + rise + .12;
    const wall = (w, h, d, m, x, y, z) => { const o = B(g, w, h, d, m, x, y, z); o.eaves = Hh; return o; };
    wall(W + .1, .8, .34, plinth, 0, .4, -D / 2); wall(W, Hh - .8, .2, larch, 0, .8 + (Hh - .8) / 2, -D / 2); wall(W + .16, .07, .4, cap, 0, .82, -D / 2);
    for (const s of [-1, 1]) {
      wall(.34, .8, D, plinth, s * W / 2, .4, 0); wall(.2, Hh - .8, D, larch, s * W / 2, .8 + (Hh - .8) / 2, 0); wall(.4, .07, D + .1, cap, s * W / 2, .82, 0);
      const tri = new THREE.ExtrudeGeometry(new THREE.Shape([[-D / 2, 0], [D / 2, 0], [0, rise]].map(p => new THREE.Vector2(...p))), { depth: .2, bevelEnabled: false });
      add(g, uvw(tri), larch, s * W / 2 + (s < 0 ? -.1 : -.1), Hh, 0, PI / 2);
      const e = grp(g, s * (W / 2 + .1), 0, 0, s * PI / 2);                // dressing the end walls
      for (const x of [-D / 2 + .1, D / 2 - .1]) B(e, .22, Hh + .1, .1, oakD, x, Hh / 2, .02); B(e, D, .2, .12, oakD, 0, Hh, .03);
      B(e, 1.5, 1.5, .08, oakD, 0, 4.35, .02); for (const k of [-1, 1]) { B(e, .66, 1.32, .09, sage, k * .345, 4.35, .05); B(e, .1, 1.5, .03, cream, k * .345, 4.35, .1, 0, 0, k * .42); }
      B(e, .16, .16, 1.1, oakD, 0, 5.35, .45); To(e, .1, .02, iron, 0, 5.16, .85); Cy(e, .012, .012, .9, C(0xc9a66a), 0, 4.65, .85);
      for (const x of [-2.4, 2.4]) { B(e, 1.3, 1.2, .08, cream, x, 2.05, .02); B(e, 1.08, .98, .06, C(0x2c3a40, .1), x, 2.05, .05); B(e, .05, .98, .08, cream, x, 2.05, .06); B(e, 1.08, .05, .08, cream, x, 2.05, .06); for (const k of [-1, 1]) B(e, .5, 1.24, .06, M('louvre', 0x5d7f68), x + k * .92, 2.05, .04); B(e, 1.4, .24, .28, oak, x, 1.3, .16); flowers(e, 40, x, 1.52, .18, .6, .1, .1, [0xe05a4a, 0xf0c44a, 0xf6f0e4, 0xc86ab0], .06); scatter(e, 40, o => { o.position.set(x + R(-.6, .6), R(1.4, 1.54), .2 + R(-.1, .14)); o.rotation.set(R(-1, 1), R(6), R(6)); o.scale.setScalar(.07); }, 0x4e7f35); }
    }
    for (const s of [-1, 1]) {                                          // the roof
      const y = ridge - Math.sin(slope) * len / 2, z = s * half / 2;
      B(g, W + 1.5, .12, len, clayTile, 0, y + .08, z, 0, s * slope); B(g, W + 1.3, .06, len - .06, M('planks', 0xa5784a, 0x6e4a2c), 0, y - .03, z, 0, s * slope);
      for (const x of [-1, 1]) B(g, .1, .26, len + .06, cream, x * (W / 2 + .76), y + .02, z, 0, s * slope);
      const ey = ridge - Math.sin(slope) * len; B(g, W + 1.4, .16, .06, cream, 0, ey + .0, s * (half + .02)); Cy(g, .075, .075, W + 1.5, copperD, 0, ey - .02, s * (half + .12), 0, PI / 2);
      for (let x = -W / 2 - .3; x <= W / 2 + .31; x += .82) B(g, .08, .12, .5, oakD, x, ey + .1, s * (half - .27), 0, s * slope);
    }
    for (let i = 0; i < 38; i++) Cy(g, .13, .13, .68, clayTile, -W / 2 - .7 + (i + .5) * (W + 1.4) / 38, ridge + .12, 0, 0, PI / 2);
    { // the clock turret, with a horse for a weathervane
      const t = grp(g, 0, ridge - .35, 0); B(t, 1.7, .9, 1.7, larch, 0, .4, 0); B(t, 1.86, .1, 1.86, cream, 0, .86, 0); for (const a of [0, 1, 2, 3]) { const q = grp(t, 0, 0, 0, a * PI / 2); B(q, 1.1, .8, .06, M('louvre', 0x5d7f68), 0, 1.33, .62); for (const x of [-.62, .62]) B(q, .16, .95, .16, cream, x, 1.35, .62); }
      B(t, 1.6, .1, 1.6, cream, 0, 1.85, 0); const cone = add(t, uvw(new THREE.ConeGeometry(1.32, 1.05, 4)), copper, 0, 2.42, 0, PI / 4); cone.geometry.computeVertexNormals();
      Cy(t, .56, .56, .08, cream, 0, .42, .87, PI / 2); Cy(t, .47, .47, .1, C(0xfbf6e6, .3), 0, .42, .88, PI / 2); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; B(t, .03, i % 3 ? .06 : .11, .02, iron, Math.sin(a) * .39, .42 + Math.cos(a) * .39, .935, 0, 0, -a); } B(t, .035, .28, .02, iron, -.09, .5, .94, 0, 0, .8); B(t, .025, .38, .02, iron, .1, .55, .945, 0, 0, -.7);
      Cy(t, .025, .025, 1.2, iron, 0, 3.4, 0); for (const a of [0, PI / 2]) { const q = grp(t, 0, 3.3, 0, a); B(q, .8, .025, .025, brass); } Sp(t, .08, brass, 0, 2.98, 0);
      const hs = [[-.62, .02], [-.5, .32], [-.7, .22], [-.78, .0], [-.72, .36], [-.42, .46], [.12, .42], [.3, .62], [.42, .84], [.5, .8], [.74, .62], [.7, .52], [.5, .56], [.42, .34], [.7, .22], [.62, .0], [.52, .16], [.26, .14], [-.26, .14], [-.34, -.1], [-.5, -.14], [-.42, .1]];
      add(t, uvw(new THREE.ExtrudeGeometry(new THREE.Shape(hs.map(p => new THREE.Vector2(...p))), { depth: .03, bevelEnabled: false })), brass, 0, 4.0, 0, .5);
    }
    B(g, W + .4, .3, .24, oakD, 0, Hh - .14, 4.1); B(g, W + .2, .22, .2, oakD, 0, Hh - .1, -.2);  // beams
    for (let i = 0; i <= 10; i++) {
      const x = -W / 2 + i * 2.4, f0 = i > 0 && i < 10;
      if (f0) { B(ins, .1, 1.3, 7.4, M('boards', 0xc08e58, 0x94663c), x, .68, -.5); B(ins, .14, .1, 7.5, oakD, x, 1.38, -.5); B(ins, .06, .06, 7.4, iron, x, 2.2, -.5); for (let z = -4; z <= 3.1; z += .28) Cy(ins, .014, .014, .8, iron, x, 1.8, z); }
      B(g, .2, 2.35, .2, oakD, x, 1.17, 3.25); Sp(g, .11, brass, x, 2.44, 3.25);
      if (i % 2 === 0) { B(g, .24, Hh, .24, oakD, x, Hh / 2, 4.1); B(g, .42, .3, .42, plinth, x, .15, 4.1); for (const s of [-1, 1]) if (Math.abs(x + s) < W / 2 + .1) B(g, .12, 1.05, .12, oakD, x + s * .38, Hh - .62, 4.1, 0, 0, -s * .8); B(g, .14, .16, D, oakD, x, Hh + .02, 0); B(g, .14, rise, .14, oakD, x, Hh + rise / 2, 0);
        const l = grp(g, x, 2.35, 4.34); B(l, .04, .04, .26, iron, 0, .3, -.02); Cy(l, .1, .12, .05, iron, 0, .16, .08); Cy(l, .075, .085, .2, lampM, 0, .03, .08); Cy(l, .1, .1, .04, iron, 0, -.09, .08); }
    }
    for (let i = 0; i < 10; i++) {
      const x = -W / 2 + (i + .5) * 2.4;
      HOMES.lamp(ins, x, 2.9, .6, 0xffd9a0, 5, 9);
      Bn(ins, 2.36, .05, 8.6, M('flag', 0xb5a68c, 0x8f826c), x, .02, .1);
      scatter(ins, 420, o => { o.position.set(x + R(-1.1, 1.1), .05 + R(.09), R(-4.3, 3.1)); o.rotation.set(-PI / 2 + R(-.35, .35), R(-.3, .3), R(6)); o.scale.set(.03, R(.16, .32), .1); }, straw);
      const r = grp(ins, x, 1.45, -4.28); for (let k = -5; k <= 5; k++) B(r, .025, .72, .025, iron, k * .14, .1, .22, 0, .42); B(r, 1.5, .04, .04, iron, 0, .43, .36); B(r, 1.5, .04, .04, iron, 0, -.24, .08); scatter(r, 90, o => { o.position.set(R(-.68, .68), R(-.12, .5), R(.04, .26)); o.rotation.set(R(-1, 1), R(6), R(6)); o.scale.set(.03, .2, .1); }, [0xb8a850, 0xa09a48, 0xd0bc68]);
      B(ins, 1.0, .5, .42, M('stone', 0x8d8474, 0xaaa08c), x + .5, .27, -4.05); B(ins, .84, .04, .28, C(0x6fa8b8, .1), x + .5, .512, -4.05);
    }
    { // names over the stalls
      const cv = Object.assign(document.createElement('canvas'), { width: 1024, height: 5 * 96 }), c = cv.getContext('2d');
      HORSE_COLOURS.forEach(([n], i) => { const X = i % 2 * 512, Y = (i >> 1) * 96; c.fillStyle = '#2f5a44'; c.fillRect(X, Y, 512, 96); c.strokeStyle = '#e4b958'; c.lineWidth = 6; c.strokeRect(X + 9, Y + 9, 494, 78); c.font = 'bold 54px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fbf0cf'; c.fillText(n, X + 256, Y + 51, 440); });
      const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map, roughness: .5 }); lit.push(m);
      HORSE_COLOURS.forEach((_, i) => { const q = new THREE.PlaneGeometry(1.25, .235), u = q.attributes.uv; for (let k = 0; k < 4; k++) { u.setX(k, (i % 2 + u.getX(k)) / 2); u.setY(k, 1 - ((i >> 1) + 1 - u.getY(k)) / 5); } const o = new THREE.Mesh(q, m); o.position.set(STABLE.x - W / 2 + (i + .5) * 2.4, Hh - .14, STABLE.z + 4.235); o.userData.nature = true; scene.add(o); });
    }
    { // in the yard: a trough and pump at one end, hay at the other
      const t = grp(g, 13.6, 0, 3.2); solid(g, 13.6, 2.85, .4, 1.35, .6); solid(g, -13.55, 1.8, .6, 1.1, .95); B(t, .75, .55, 1.9, plinth, 0, .28, 0); B(t, .55, .03, 1.7, C(0x5a9aac, .08), 0, .5, 0); Cy(t, .08, .1, 1.3, copperD, 0, .65, -1.25); Sp(t, .12, copperD, 0, 1.34, -1.25); Tube(t, [[0, 1.1, -1.2], [0, 1.12, -.95], [0, .95, -.85]], .035, copperD); Tube(t, [[0, 1.3, -1.3], [0, 1.45, -1.6], [0, 1.0, -1.75]], .022, copperD);
      const hy = (x, y, z, ry) => { const b = grp(g, x, y, z, ry); B(b, 1.05, .45, .5, M('thatch', 0xd8b45c, 0xb48a3c), 0, .23, 0, 0, 0, 0, .05); for (const k of [-.27, .27]) B(b, .025, .47, .52, C(0x9a4a34), k, .23, 0); };
      hy(-13.3, 0, 1.2, PI / 2 + .05); hy(-13.3, 0, 2.35, PI / 2 - .06); hy(-13.3, .46, 1.8, PI / 2 + .12); hy(-13.9, 0, 1.8, PI / 2);
      const f1 = grp(g, -13.2, 0, 3.9, .5); Cy(f1, .018, .018, 1.5, oak, 0, .9, -.1, .12);  for (const k of [-.08, 0, .08]) B(f1, .015, .36, .015, iron, k, .18, 0);
    }
    add(ins, sheet(W - .2, Hh), M('boards', 0xc08e58, 0x94663c), 0, 0, -D / 2 + .19); put(g); far.push({ m: put(ins, { hx: 14, hz: 6, y0: 0, h: 7 }), x: STABLE.x, z: STABLE.z, reach: [110, 80, 55, 45] }); noTufts(STABLE.x, STABLE.z + 7, 30, 11);
    { const s = at(STABLE.x, STABLE.z + half + .22); B(s, 4.4, .92, .1, oakD, 0, Hh - .02 + .35, 0); for (const x of [-1.9, 1.9]) { B(s, .05, .5, .05, iron, x, Hh + .9, 0); } put(s); face(s, board('STABLES', '#2f5a44'), 4.2, .8, 0, Hh + .33, .06); }
    lay(ground('cobble', `
      vec2 q = p - vec2(${f(STABLE.x)}, ${f(STABLE.z + 8.1)}); a = 1.0 - smoothstep(-0.25, 0.3, bx(q, vec2(12.6, 4.1)) + (ns(p * 2.2) - 0.5) * 0.9);
      c = mix(${col(0xa8987e)}, ${col(0x8a7c68)}, ns(p * 3.1)) * lum * (0.8 + 0.4 * fb(p * 0.4)); c *= 0.62 + 0.38 * smoothstep(-4.1, -2.6, q.y);
      float drain = ln(q.y - 1.2, 0.16); c *= 1.0 - 0.5 * drain; float st = smoothstep(0.7, 0.9, ns(vec2(p.x * 5.0 + p.y * 2.0, p.y * 11.0))) * smoothstep(0.5, 0.8, fb(p * 0.7 + 4.0) + 0.25 * smoothstep(0.0, -4.0, q.y)); c = mix(c, ${col(0xd8b45c)}, st * 0.75);`, { soft: 1 }), STABLE.x - 13.4, STABLE.x + 13.4, STABLE.z + 3.9, STABLE.z + 13, .024);
  }

  // ==================== archery ====================
  const { x: RX, z: RZ, len: RL } = ARCHERY;
  lay(ground('grass', `
    vec2 q = p - vec2(${f(RX)}, ${f(RZ)}); a = 1.0 - smoothstep(-0.3, 0.3, bx(q - vec2(17.0, 0.0), vec2(22.7, 6.8)) + (ns(p * 1.7) - 0.5) * 0.6); if (a < 0.01) discard;
    float sw = bands((q.y + 1.25) / 5.0); ${grassy()}
    float worn = smoothstep(1.0, 0.2, abs(q.x + 0.5) + (fb(p * 1.2) - 0.4) * 1.6) * step(abs(q.y), 6.4); worn = max(worn, 0.8 * smoothstep(1.0, 0.2, abs(q.x - 32.9) * 0.8 + (fb(p * 1.2) - 0.4) * 1.6) * step(abs(q.y), 6.2)); c = mix(c, ${col(0x9a8150)} * lum, worn * 0.6);
    float l = ln(q.x, 0.075) * step(abs(q.y), 6.5); l = max(l, ln(q.x + 3.0, 0.04) * step(abs(q.y), 6.5)); for (int i = 1; i < 4; i++) l = max(l, ln(q.x - float(i) * 10.0, 0.04) * step(abs(q.y), 6.5) * 0.8);
    l = max(l, ln(fract(q.y / 2.5) * 2.5 - 1.25, 0.03) * step(abs(q.y), 6.5) * step(0.0, q.x) * step(q.x, 1.4)); c = mix(c, ${chalk}, l * 0.92);`, { soft: 1 }), RX - 6.6, RX + RL + 6.4, RZ - 7.3, RZ + 7.3);
  { // the backstop: boards below, netting above, on a turf bank
    const g = at(RX + RL + 2.4, RZ, -PI / 2), W = 13.4;
    for (let i = 0; i <= 6; i++) { const x = -W / 2 + i * W / 6; B(g, .18, 3.7, .18, oak, x, 1.85, 0); B(g, .24, .08, .24, copperD, x, 3.73, 0); B(g, .1, 2.0, .1, oak, x, .9, -.65, 0, .62); }
    for (let i = 0; i < 6; i++) { const x = -W / 2 + (i + .5) * W / 6; B(g, W / 6 - .16, 2.1, .09, M('planks', 0x96704a, 0x6e4c2e), x, 1.15, 0); for (let k = -4; k <= 4; k++) B(g, .012, 1.4, .012, C(0x3c5a48), x + k * .23, 2.95, 0); for (let k = 0; k < 7; k++) B(g, W / 6 - .18, .012, .012, C(0x3c5a48), x, 2.35 + k * .21, 0); }
    solid(g, 0, 0, W / 2 + .1, .15, 3.7);
    B(g, W + .1, .1, .12, oak, 0, 3.66, 0);
    for (let i = 0; i < 5; i++) { const x = -5 + i * 2.5; Cy(g, .3, .3, .05, C(0x24508c, .4), x, 2.85, .1, PI / 2); }
    scatter(g, 500, o => { o.position.set(R(-W / 2, W / 2), R(.02, .22), .1 + R(.25)); o.rotation.set(R(-.4, .4), R(6), R(-.4, .4)); o.scale.set(.05, .14, .1); }, [0x4e7f35, 0x6a9c48, 0x82a850]);
    const cv = Object.assign(document.createElement('canvas'), { width: 640, height: 128 }), c = cv.getContext('2d'); c.font = 'bold 84px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 0; i < 5; i++) { c.fillStyle = '#24508c'; c.fillRect(i * 128, 0, 128, 128); c.fillStyle = '#fbf0cf'; c.fillText(i + 1, 64 + i * 128, 68); }
    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshStandardMaterial({ map, roughness: .5 }); put(g);
    for (let i = 0; i < 5; i++) { const q = new THREE.CircleGeometry(.25, 24), u = q.attributes.uv; for (let k = 0; k < u.count; k++) u.setX(k, (i + u.getX(k)) / 5); const o = new THREE.Mesh(q, m); o.position.set(-5 + i * 2.5, 2.85, .135).applyMatrix4(g.matrixWorld); o.rotation.y = -PI / 2; o.userData.nature = true; scene.add(o); }
    for (const z of [-1, 1]) { const w = at(RX + .1, RZ + z * 6.7); B(w, .3, .16, .3, cap, 0, .08, 0); Cy(w, .035, .045, 3.0, white, 0, 1.6, 0); add(w, KIT.flag(.8, .42, .2, 'v'), C(z < 0 ? 0xd94848 : 0xf0c030, .6, { side: THREE.DoubleSide }), .04, 2.85, 0, -.4); put(w); }
  }

  // ==================== golf ====================
  // One course from the tennis road right across to the old river bed: out along the east side in long
  // rows, west beside the river, and home again to the sign
  {
    const g = GOLF_BOUNDS, mid = GOLF.map(h => h.bend), traps = GOLF_TRAPS, ponds = GOLF_PONDS, out = golfOut, wob = golfBlob;
    const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
    const play = (x, z) => GOLF.reduce((m, h, i) => Math.min(m, seg(x, z, h.tee, mid[i]), seg(x, z, mid[i], h.cup)), 99);          // metres from the line of play
    const vecs = (n, l) => `vec${n}[${l.length}](${l.map(t => `vec${n}(${t.map(f).join(',')})`).join(',')})`;
    // How far every spot is from the fairways, greens, sand and water, worked out once here:
    // doing it for each point of the picture was the dearest thing in the park
    const FX = 30, FZ = 66, FW = 114, FD = 86, NX = 760, NZ = 574, field = new Uint16Array(NX * NZ * 4), half = THREE.DataUtils.toHalfFloat;
    const shape = new THREE.DataTexture(field, NX, NZ, THREE.RGBAFormat, THREE.HalfFloatType); shape.minFilter = shape.magFilter = THREE.LinearFilter;
    LATER.add([88, 110], function* () { for (let j = 0, k = 0; j < NZ; j++) { yield; for (let i = 0; i < NX; i++) {
      const x = FX + (i + .5) / NX * FW, z = FZ + (j + .5) / NZ * FD; let green = 99, trap = 9, pond = 9;
      GOLF.forEach((h, q) => { const a = x - h.cup[0], b = z - h.cup[1], l = Math.hypot(a * .88, b); if (l < 12) { const n = Math.atan2(b, a); green = Math.min(green, l - 3.5 - .4 * Math.sin(n * 2 + q * 1.7) - .2 * Math.sin(n * 3 + q)); } });
      for (const t of traps) if (Math.abs(x - t[0]) < 6 && Math.abs(z - t[1]) < 6) trap = Math.min(trap, wob(x, z, t));
      for (const t of ponds) pond = Math.min(pond, wob(x, z, t));
      for (const v of [play(x, z), green, trap, pond]) field[k++] = half(v);
    } } shape.needsUpdate = true; });
    const turf = ground('grass', `
      vec4 sh_ = texture2D(uShape, (p - vec2(${f(FX)}, ${f(FZ)})) / vec2(${f(FW)}, ${f(FD)})); float w = fb(p * 0.38) - 0.5, green = sh_.y, trap = sh_.z, pond = sh_.w, fair = sh_.x - 3.5 - w * 3.2, tee = 99.0;
      const vec2 H[12] = ${vecs(2, GOLF.map(h => h.tee))}; for (int i = 0; i < 12; i++) tee = min(tee, bx(p - H[i], vec2(2.2)) - 0.15);
      fair = min(fair, green - 1.1);
      float edge = max(max(max(31.0 - p.x, p.x - 143.4), max(66.9 - p.y, min(79.6 - p.y, 79.8 - p.x))), max(dot(p - vec2(40.0, 112.0), vec2(-34.0, 52.0)) / 62.13, dot(p - vec2(92.0, 146.0), vec2(-14.0, 58.0)) / 59.67) + 7.4) + 1.2 + (fb(p * 0.5) - 0.5) * 3.0; a = 1.0 - smoothstep(-1.0, 0.4, min(edge, fair - 0.6)); if (a < 0.01) discard;
      // long rough: olive, going to gold
      c = mix(${col(0x6f9443)}, ${col(0xa9ad58)}, smoothstep(0.2, 0.85, fb(p * 0.22 + 3.0))) * mix(1.0, lum, 0.8) * (0.9 + 0.2 * fb(p * 1.1)); gBump = 1.4;
      // the first cut, then the fairway: one clean green with only a whisper of a mown check
      float cut = 1.0 - smoothstep(0.55, 0.85, fair + (ns(p * 4.0) - 0.5) * 0.35); c = mix(c, ${col(0x4c8a36)} * lum, cut); gBump = mix(gBump, 1.0, cut);
      float chk = bands((p.x + p.y) / 4.2) * 0.5 + bands((p.x - p.y) / 4.2) * 0.5, fw = 1.0 - smoothstep(-0.06, 0.06, fair); c = mix(c, mix(${col(0x68ab45)}, ${col(0x74b84e)}, chk) * mix(1.0, lum, 0.7) * (0.93 + 0.14 * fb(p * 0.2)), fw); gBump = mix(gBump, 0.7, fw);
      // collar and green: smooth as cloth, a touch darker towards the edge so that it looks domed
      float co = within(green - 0.4), gr = within(green); c = mix(c, ${col(0x57983c)} * lum, co); c = mix(c, mix(${col(0x86c766)}, ${col(0x9bd67a)}, smoothstep(0.0, -2.2, green)) * mix(1.0, lum, 0.22), gr); gBump = mix(gBump, 0.2, gr);
      float te = within(tee); c = mix(c, ${col(0x7cbf55)} * mix(1.0, lum, 0.45), te); gBump = mix(gBump, 0.4, te);
      // bunkers: a dark turf face, pale sand, raked in rings
      c = mix(c, ${col(0x3f6c2a)} * lum, smoothstep(1.3, 1.1, trap) * 0.75); float tr = within((trap - 1.0) * 1.3); vec3 sd = mix(${col(0xfbf2d8)}, ${col(0xe8d6ab)}, fb(p * 1.3)) * mix(1.0, lum, 0.4) * (0.95 + 0.05 * sin(trap * 34.0)); sd *= 0.66 + 0.34 * smoothstep(1.0, 0.72, trap); c = mix(c, sd, tr);
      c = mix(c, ${col(0x6d5f45)} * lum, smoothstep(1.22, 1.04, pond)); if (pond < 0.92) discard; gFlood = 0.0;`, { soft: 1, uniforms: { uShape: { value: shape } }, fns: 'uniform sampler2D uShape;' });
    // fine squares only where the ground rises, round the sand and water
    const rises = (x, z) => traps.some(t => Math.abs(x - t[0]) < 7 && Math.abs(z - t[1]) < 7) || ponds.some(t => Math.abs(x - t[0]) < t[2] + 5 && Math.abs(z - t[1]) < t[3] + 5), sq = (x, z) => [Math.floor((x - 30) / 4) * 4 + 32, Math.floor((z - 64) / 4) * 4 + 66];
    lay(turf, 30, 146, 64, 152, .022, 4, null, (x, z) => out(x + 2, z + 2) < 4.5 && !rises(...sq(x + .01, z + .01)));
    lay(turf, 30, 146, 64, 152, .022, .4, golfRise, (x, z) => rises(...sq(x + .01, z + .01)) && out(x, z) < 1.5);

    // ---- what grows in the rough: kept well off every line of play ----
    // Kept in 40 m patches: the grass and heather are drawn close by on a good device only, the bushes and reeds from further off
    const patches = {}, patch = (kind, x, z) => { const i = Math.floor(x / 40), j = Math.floor(z / 40); return (patches[[kind, i, j]] ??= { kind, x: i * 40 + 20, z: j * 40 + 20, g: new THREE.Group() }).g; };
    const root = new THREE.Group(), free = (x, z, r) => out(x, z) < -1.6 && play(x, z) > r && traps.every(t => wob(x, z, t) > 1.5) && ponds.every(t => wob(x, z, t) > 1.35) && obstacles.every(o => x < o.minX - 1.2 || x > o.maxX + 1.2 || z < o.minZ - 1.2 || z > o.maxZ + 1.2);
    const spots = (n, r, gap) => { const out = []; for (let k = 0; k < n * 60 && out.length < n; k++) { const x = R(32, 143), z = R(68, 150); if (free(x, z, r) && out.every(o => Math.hypot(o[0] - x, o[1] - z) > gap)) out.push([x, z]); } return out; };
    const blades = [];
    for (let k = 0; k < 30000 && blades.length < 8500; k++) { const x = R(32, 143), z = R(68, 150); if (free(x, z, 5.2)) blades.push([x, z]); }
    const beds = new Map(); for (const b of blades) { const k = patch('grass', ...b); if (!beds.has(k)) beds.set(k, []); beds.get(k).push(b); }
    for (const [k, bed] of beds) scatter(k, bed.length, (o, i) => { const s = R(.7, 1.3); o.position.set(bed[i][0], .13 * s, bed[i][1]); o.rotation.set(R(-.3, .3), R(6), R(-.3, .3)); o.scale.set(.05, .24 * s, .1); }, [0xb9b060, 0x98a650, 0xcfc278, 0x7d9a46]);
    for (const [x, z] of spots(34, 6.6, 4)) { const n = 1 + Math.floor(R(3)); for (let k = 0; k < n; k++) { const r = R(.35, .62), a = x + (k ? R(-.8, .8) : 0), b = z + (k ? R(-.8, .8) : 0); HOMES.bush(patch('bush', x, z), a, r * .6, b, r, 0x5f8a3a, 120, .95); scatter(patch('bush', x, z), 90, o => { const n = R(6.28), e = R(.15, 1.45), k = r * 1.05; o.position.set(a + Math.cos(n) * Math.cos(e) * k, r * .6 + Math.sin(e) * k * .85, b + Math.sin(n) * Math.cos(e) * k); o.rotation.set(R(6), R(6), R(6)); o.scale.setScalar(R(.05, .085)); }, [0xf6cf2e, 0xffdf5a, 0xeebc22]); } }
    for (const [x, z] of spots(44, 6, 2.6)) flowers(patch('grass', x, z), 150, x, .14, z, .8, .1, .6, [0xb56aa8, 0xcf8cc0, 0x9a5a96, 0x6f8a4a], .04);
    for (const [x, z] of ponds.flatMap(t => Array.from({ length: 50 }, (_, i) => { const n = i / 50 * PI * 2, k = 1.1 / (1 + .1 * Math.sin(n * 3 + t[0])); return [t[0] + Math.cos(n) * t[2] * k, t[1] + Math.sin(n) * t[3] * k]; }))) { const o = Sp(root, R(.14, .3), M('stone', 0x9c917d, 0xc6baa0), x + R(-.1, .1), .06, z + R(-.1, .1), 1.2, .6, 1); o.rotation.y = R(6); }
    for (const t of ponds) {
      for (const [n0, n1] of [[.3, 1.2], [3.3, 4.3]]) for (let k = 0; k < 40; k++) { const n = R(n0, n1), r = R(.84, 1.02), x = t[0] + Math.cos(n) * t[2] * r, z = t[1] + Math.sin(n) * t[3] * r, h = R(.7, 1.3); Cy(patch('bush', ...t), .012, .018, h, C(0x5f8a3c), x, h / 2, z, R(-.12, .12), R(-.12, .12)); if (k % 3 === 0) Cy(patch('bush', ...t), .035, .035, .2, C(0x6e4526), x, h, z); }
      for (let k = 0; k < 16; k++) { const n = R(6.28), r = R(.25, .7), x = t[0] + Math.cos(n) * t[2] * r, z = t[1] + Math.sin(n) * t[3] * r; Cy(root, .26, .26, .03, C(0x5c9a48, .4), x, .1, z); if (k % 3 === 0) flowers(root, 9, x, .16, z, .07, .04, .07, [0xf8e6ee, 0xf0a8c4], .07); }
    }
    // ---- tees: turf held in by sleepers, with markers and a stone ----
    GOLF.forEach((h, i) => {
      const [x, z] = h.tee, G2 = grp(root, x, 0, z), a = Math.atan2(h.cup[1] - z, h.cup[0] - x), sl = wood(0x7a5a3a);
      for (const s of [-1, 1]) { B(G2, 5, .1, .16, sl, 0, .04, s * 2.45); B(G2, .16, .1, 4.8, sl, s * 2.45, .04, 0); }
      const m = grp(G2, 0, .03, 0, -a); for (const s of [-1, 1]) { Sp(m, .1, C([0xd94848, 0xf6f3ea, 0x2f6cc0][i % 3], .2), .95, .1, s * 1.05); Cy(m, .02, .02, .1, iron, .95, 0, s * 1.05); }
      B(G2, .7, .62, .3, C(0xe4dcc6, .7), -1.3, .3, -3, .2, 0, 0, .06); B(G2, 1.2, .07, .34, oak, .5, .44, -3.05); for (const s of [-.4, .4]) B(G2, .1, .42, .3, oakD, .5 + s, .21, -3.05); solid(G2, -1.3, -3, .36, .2, .65); solid(G2, .5, -3.05, .6, .18, .48);
    });
    put(root, null, true);
    for (const k of Object.values(patches)) far.push({ m: put(k.g, null, false), x: k.x, z: k.z, reach: k.kind === 'bush' ? [150, 120, 90, 60] : [75, 60, 0, 0] });
    const cv = Object.assign(document.createElement('canvas'), { width: 768, height: 64 }), c = cv.getContext('2d'); c.font = 'bold 54px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#2b2a22'; for (let i = 0; i < 12; i++) c.fillText(i + 1, 32 + i * 64, 34);
    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; const nm = new THREE.MeshStandardMaterial({ map, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
    GOLF.forEach((h, i) => { for (const s of [0, 1]) { const q = new THREE.PlaneGeometry(.44, .44), u = q.attributes.uv; for (let k = 0; k < 4; k++) u.setX(k, (i + u.getX(k)) / 12); const o = new THREE.Mesh(q, nm), ry = .2 + s * PI; o.position.set(h.tee[0] - 1.3 + Math.sin(ry) * .158, .34, h.tee[1] - 3 + Math.cos(ry) * .158); o.rotation.y = ry; o.userData.nature = true; scene.add(o); far.push({ m: o, x: h.tee[0], z: h.tee[1], reach: [20, 20, 10, 5] }); } });
    // ---- the ponds ----
    const rip = bake(256, (u, v) => [1, fbm(u, v, 5, 3, 3) + .4 * noise(u, v, 14, 14, 8)], 4).normalMap; rip.repeat.set(.4, .4); GOLF.ripple = rip;
    const pm = new THREE.MeshStandardMaterial({ color: 0x1d6070, roughness: .1,  normalMap: rip, envMapIntensity: .8 }); pm.normalScale.setScalar(.3); mirrors(pm, ponds[0][0], ponds[0][1]); pm.userData.nature = true;
    for (const t of ponds) { const shp = new THREE.Shape(Array.from({ length: 60 }, (_, i) => { const n = i / 60 * PI * 2, d = [Math.cos(n), Math.sin(n)]; let k = 1; for (let j = 0; j < 8; j++) k += 1.06 - wob(t[0] + d[0] * t[2] * k, t[1] + d[1] * t[3] * k, t); return new THREE.Vector2(d[0] * t[2] * k, -d[1] * t[3] * k); })); const o = new THREE.Mesh(new THREE.ShapeGeometry(shp).rotateX(-PI / 2), pm); o.position.set(t[0], .07, t[1]); o.receiveShadow = true; o.userData.nature = true; scene.add(o); }
    GOLF.forEach((h, i) => { for (const [a, b] of [[h.tee, mid[i]], [mid[i], h.cup]]) for (let k = 0; k <= 4; k++) noTufts(a[0] + (b[0] - a[0]) * k / 4, a[1] + (b[1] - a[1]) * k / 4, 8.4, 8.4); });
    for (const t of ponds) noTufts(t[0], t[1], t[2] * 2.3, t[3] * 2.3);
  }

  // ==================== the fixtures booth ====================
  {
    const g = at(BOOTH.x, BOOTH.z, -PI / 2), red = M('weave', 0xc23a34, 0xa82c2a), crm = M('weave', 0xf6ecd2, 0xe4d6b4);
    B(g, 6.2, .1, 4.4, M('planks', 0xa87c50, 0x7a5636), 0, .05, .3); B(g, 6.3, .08, 4.5, cap, 0, .02, .3);
    for (const x of [-2.4, 2.4]) for (const z of [-1.4, 1.4]) { B(g, .17, 2.5, .17, oak, x, 1.3, z); B(g, .3, .2, .3, plinth, x, .16, z); B(g, .09, .7, .09, oak, x - Math.sign(x) * .24, 2.2, z, 0, 0, -Math.sign(x) * -.75); }
    for (const z of [-1.4, 1.4]) B(g, 5.2, .16, .14, oak, 0, 2.52, z); for (const x of [-2.4, 2.4]) { B(g, .14, .14, 3, oak, x, 2.52, 0); B(g, .12, .8, .12, oak, x, 2.95, 0); }
    // the counter, panelled, with a thick oak top
    B(g, 5.1, .96, .46, sage, 0, .6, -1.1); for (let i = 0; i < 5; i++) { B(g, .82, .66, .04, cream, -2 + i, .6, -.87); B(g, .68, .52, .05, C([0xc23a34, 0x24508c, 0x2f7a4c, 0xe0a030, 0x7a4a94][i], .4), -2 + i, .6, -.86); }
    B(g, 5.4, .1, .78, wood(0xa87444), 0, 1.13, -1.08); B(g, 5.1, 1.1, .06, larch, 0, .68, -1.36);
    // striped canvas, scalloped
    const N = 12, w = 5.9 / N, rs = Math.atan2(.85, 2.0), l = Math.hypot(.85, 2.05);
    for (let i = 0; i < N; i++) for (const s of [-1, 1]) { const m = i % 2 ? crm : red, x = -2.95 + (i + .5) * w; B(g, w, .045, l, m, x, 2.98, s * 1.02, 0, s * rs); const e = add(g, uvw(new THREE.CylinderGeometry(w / 2, w / 2, .035, 12, 1, false, 0, PI)), m, x, 2.44, s * 2.05, 0, PI / 2, 0); e.rotation.set(PI / 2, PI / 2, 0, 'XYZ'); B(g, w, .16, .035, m, x, 2.5, s * 2.05); }
    Cy(g, .06, .06, 6.0, oakD, 0, 3.42, 0, 0, PI / 2); for (const x of [-3, 3]) Sp(g, .1, brass, x, 3.42, 0);
    for (let i = 0; i < 15; i++) { const t = i / 14, y = 2.36 - Math.sin(t * PI) * .26; add(g, uvw(new THREE.ConeGeometry(.12, .28, 3)), C([0xd94848, 0xf0c030, 0x3c8ac4, 0x48a04a, 0xc05aa8][i % 5], .7), -2.35 + t * 4.7, y - .14, 1.52, 0, PI); } Tube(g, Array.from({ length: 9 }, (_, i) => [-2.4 + i * .6, 2.38 - Math.sin(i / 8 * PI) * .26, 1.52]), .012, white);
    Cy(g, .05, .07, 5.6, white, -2.75, 2.8, 1.7); Sp(g, .1, brass, -2.75, 5.65, 1.7); add(g, KIT.flag(1.6, .8, .18, 'swallow'), C(0xf0c030, .6, { side: THREE.DoubleSide }), -2.7, 5.15, 1.7);
    for (const x of [-3.4, 3.4]) { const b = grp(g, x, 0, .7); solid(g, x, .7, .3, .3, .9); Cy(b, .3, .24, .42, M('grain', 0x8a6038), 0, .21, 0); for (const y of [.1, .32]) To(b, .285, .018, iron, 0, y, 0, PI / 2); HOMES.bush(b, 0, .56, 0, .27, 0x5b8a3c, 60); flowers(b, 34, 0, .68, 0, .26, .14, .26, [0xe05a4a, 0xf6f0e4, 0xf0c44a], .06); }
    for (const x of [-1.5, 1.5]) { const k = grp(g, x, 2.36, 1.2); Cy(k, .1, .13, .06, iron, 0, .05, 0); Cy(k, .09, .1, .18, lampM, 0, -.07, 0); }
    put(g); lay(ground('clay', `float d = length((p - vec2(${f(BOOTH.x)}, ${f(BOOTH.z)})) / vec2(2.3, 3.0)); a = uNight * 0.4 * smoothstep(1.0, 0.0, d); if (a < 0.01) discard; c = vec3(1.0, 0.72, 0.4); gFlood = 0.5;`, { soft: 1, up: 6 }), BOOTH.x - 2.4, BOOTH.x + 2.1, BOOTH.z - 3.1, BOOTH.z + 3.1, .108);
    // the notice board behind the counter
    const cv = Object.assign(document.createElement('canvas'), { width: 1024, height: 288 }), c = cv.getContext('2d'); c.fillStyle = '#24362f'; c.fillRect(0, 0, 1024, 288); for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(255,255,255,${.01 + i % 5 * .006})`; c.fillRect(i * 173 % 1000, i * 61 % 280, 120, 5); }
    c.fillStyle = '#f4efdc'; c.textAlign = 'center'; c.font = 'bold 50px Georgia, serif'; c.fillText("TODAY'S FIXTURES", 512, 62); c.font = '34px Georgia, serif'; ['Sprint', 'Swimming', 'Archery', 'Tennis', 'The Derby', 'Football', 'Golf', 'Hurdles', 'Regatta'].forEach((t, i) => { c.fillStyle = ['#f4efdc', '#f0cc6a', '#a8d8e8'][i % 3]; c.fillText(t, 190 + (i % 3) * 322, 126 + (i / 3 | 0) * 58); });
    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const bm = new THREE.MeshStandardMaterial({ map, roughness: .9 }); face(g, bm, 3.5, .98, 0, 1.93, -1.36);
    const fr = at(BOOTH.x, BOOTH.z, -PI / 2); B(fr, 3.7, 1.18, .08, oak, 0, 1.93, -1.42); B(fr, 3.9, .86, .1, oakD, 0, 3.85, 0); for (const x of [-1.6, 1.6]) B(fr, .1, .5, .1, oakD, x, 3.4, 0); put(fr); for (const s of [0, 1]) face(g, board('FIXTURES', '#a43f2a'), 3.7, .74, 0, 3.85, s ? -.06 : .06, s * PI);
    for (const x of [-1.9, 1.9]) {                                      // the trophies are the cup already made for the game
      const k = new THREE.Group(), cup = new THREE.Mesh(new THREE.CylinderGeometry(.16, .09, .3, 10), mat.lamp); cup.position.y = .15; k.add(cup); newLook(k, 'cup', [], { far: 40 }); k.position.set(x, 1.18, -1.0).applyMatrix4(g.matrixWorld); k.rotation.y = -PI / 2; scene.add(k);
    }
  }

  // ==================== the swimming pool ====================
  const waterU = [], panesM = [];
  {
    const { x, z, hw, hd } = POOL, E = 5.0, CR = 3.0, t = .3, out = at(x, z), inn = at(x, z), glassP = [];
    const arch = k => { const u = k * 2 - 1; return [u * (hd + .75), E + CR * (1 - u * u) - .12]; };       // [z, y] over the hall
    // ---- the long sides: brick below, a big window in every bay, piers between ----
    const bays = 8, bw = hw * 2 / bays, holes = Array.from({ length: bays }, (_, i) => ({ x: -hw + (i + .5) * bw, y: 2.85, w: 2.7, h: 3.0 }));
    for (const s of [-1, 1]) {
      const o = grp(out, 0, 0, s * (hd + t / 2), s < 0 ? PI : 0), n = grp(inn, 0, 0, s * (hd - t / 2), s < 0 ? 0 : PI);
      add(o, sheet(hw * 2 + t, E, holes), render).eaves = E; add(n, sheet(hw * 2 - t, E, holes), render);
      const pl = B(o, hw * 2 + t, 1.0, .12, brick, 0, .5, .05); pl.eaves = E; B(o, hw * 2 + t + .1, .08, .22, cap, 0, 1.04, .06); add(n, sheet(hw * 2 - t, 1.25), M('tile', 0x5fb0bc, 0xe8efe6), 0, 0, .02); B(n, hw * 2 - t, .06, .06, white, 0, 1.28, .03); B(o, hw * 2 + t + .2, .3, .2, cream, 0, E - .15, .08);
      for (let i = 0; i <= bays; i++) { const px = -hw + i * bw; B(o, .55, E - .1, .26, brick, px, E / 2, .1).eaves = E; B(o, .68, .16, .38, cap, px, E - .32, .12); }
      for (const h of holes) {
        B(o, 2.95, .12, .34, cap, h.x, 1.32, .02); B(o, 2.9, .16, .16, cream, h.x, 4.42, .04);
        for (const a of [-1.35, -.45, .45, 1.35]) B(o, .07, 3.0, .12, white, h.x + a, 2.85, -t / 2); for (const y of [1.4, 3.35, 4.3]) B(o, 2.7, .07, .12, white, h.x, y, -t / 2); for (const a of [-1.36, 1.36]) B(o, .04, 3, t, render, h.x + a, 2.85, -t / 2);
        glassP.push([x + (s < 0 ? -h.x : h.x), 2.85, z + s * hd, 2.7, 3.0, s < 0 ? PI : 0]);
      }
    }
    // ---- the ends, arched, with a fan of glass ----
    for (const s of [-1, 1]) {
      const pts = [[-hd - t / 2, 0], [hd + t / 2, 0], [hd + t / 2, E]]; for (let i = 24; i >= 0; i--) { const [a, b] = arch(i / 24); if (Math.abs(a) < hd + t / 2) pts.push([a, b]); } pts.push([-hd - t / 2, E]);
      const shp = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), fan = new THREE.Path(); fan.moveTo(3.9, 4.15); fan.absellipse(0, 4.15, 3.9, 2.9, 0, PI); fan.lineTo(3.9, 4.15); shp.holes.push(fan);
      const wins = s < 0 ? [-8.4, -5.4, 5.4, 8.4] : [-6.6, -2.2, 2.2, 6.6];
      if (s < 0) shp.holes.push(new THREE.Path([[-1.6, 0], [-1.6, 2.4], [1.6, 2.4], [1.6, 0]].map(p => new THREE.Vector2(...p)))); for (const k of wins) shp.holes.push(new THREE.Path([[k - 1.2, 1.35], [k - 1.2, 3.5], [k + 1.2, 3.5], [k + 1.2, 1.35]].map(p => new THREE.Vector2(...p))));
      const geo = new THREE.ExtrudeGeometry(shp, { depth: t, bevelEnabled: false, curveSegments: 20 }), e = grp(out, s * hw, 0, 0, s * PI / 2); add(e, uvw(geo, 'x', false), render, 0, 0, -t / 2).eaves = 9;
      const segs = s < 0 ? [[-(hd + 1.6) / 2 - .1, hd - 1.3], [(hd + 1.6) / 2 + .1, hd - 1.3]] : [[0, hd * 2 + t]];
      for (const [cx, l] of segs) { B(e, l, 1.0, .12, brick, cx, .5, t / 2 + .05).eaves = 9; B(e, l + .1, .08, .22, cap, cx, 1.04, t / 2 + .06); const n = grp(inn, s * (hw - t / 2 - .02), 0, 0, -s * PI / 2); add(n, sheet(l - .3, 1.25), M('tile', 0x5fb0bc, 0xe8efe6), -cx, 0, 0); B(n, l - .3, .06, .06, white, -cx, 1.28, .02); }
      for (const k of [-1, 1]) B(e, .6, E + .15, .3, brick, k * (hd + .02), E / 2, t / 2).eaves = 9;
      const bar = (a, b, w = .07) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); B(e, d, w, .13, white, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, 0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])); }, el = (a, k) => [Math.cos(a) * 3.9 * k, 4.15 + Math.sin(a) * 2.9 * k];
      bar([-3.9, 4.18], [3.9, 4.18], .12); for (let i = 1; i < 8; i++) bar(el(i / 8 * PI, .3), el(i / 8 * PI, 1)); for (const k of [.3, .66, 1]) for (let i = 0; i < 18; i++) bar(el(i / 18 * PI, k), el((i + 1) / 18 * PI, k), k === 1 ? .13 : .06);
      for (let i = 0; i < 18; i++) { const a = el(i / 18 * PI, 1.07), b = el((i + 1) / 18 * PI, 1.07); B(e, Math.hypot(b[0] - a[0], b[1] - a[1]) + .05, .32, .1, brick, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, t / 2 + .03, 0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])); } B(e, .5, .62, .2, cap, 0, 7.24, t / 2 + .05); B(e, 8.6, .14, .26, cap, 0, 4.06, t / 2 + .06);
      for (const k of wins) { for (const a of [-1.2, 0, 1.2]) B(e, .07, 2.15, .12, white, k + a, 2.42, 0); for (const y of [1.4, 2.7, 3.46]) B(e, 2.4, .07, .12, white, k, y, 0); B(e, 2.7, .12, .34, cap, k, 1.32, t / 2); glassP.push([x + s * hw, 2.42, z - s * k, 2.4, 2.15, PI / 2]); B(e, 2.9, .3, .1, brick, k, 3.68, t / 2 + .03); B(e, .34, .4, .16, cap, k, 3.7, t / 2 + .04); }
      for (const k of [-1, 1]) { B(e, .55, 6.2, .24, brick, k * 4.55 - k * .6 + k * .1, 3.1, t / 2 + .06).eaves = 9; B(e, .7, .18, .36, cap, k * 4.05, 6.2, t / 2 + .08); }
      if (s < 0) { // the way in: a canopy on iron brackets, steps, lamps and planters
        for (const k of [-1.7, 1.7]) B(e, .22, 2.6, .42, oakD, k, 1.3, 0); B(e, 3.6, .24, .42, oakD, 0, 2.5, 0); B(e, 4.6, .1, 1.7, copper, 0, 2.86, 1.0, 0, .08); B(e, 4.7, .2, .08, cream, 0, 2.78, 1.84); for (const k of [-1.95, 1.95]) { B(e, .07, .07, 1.5, iron, k, 2.7, .9); B(e, .06, 1.5, .06, iron, k, 2.2, .75, 0, .95); }
        for (const k of [-2.5, 2.5]) { B(e, .1, .1, .3, iron, k, 2.35, .3); Sp(e, .16, lampM, k, 2.32, .5); Cy(e, .1, .17, .1, iron, k, 2.5, .5); B(e, 1.0, .5, .5, M('stone', 0x9c917d, 0xc6baa0), k * 1.35, .25, .8); addObstacle(x + s * hw - .8, z + k * 1.35, .25, .5, 0, .9); HOMES.bush(e, k * 1.35, .72, .8, .36, 0x4b7a35, 110); flowers(e, 40, k * 1.35, .86, .85, .42, .16, .2, [0x4aa0d8, 0xf6f0e4, 0xf0c44a], .07); }
        B(e, 5.0, .06, 9.9, M('flag', 0xe0d2b4, 0xb8aa8e), 0, .03, 5.1); B(e, 5.8, .9, .1, C(0x1f6f8c), 0, 3.5, t / 2 + .06);
      }
    }
    face(at(x - hw - t / 2 - .13, z, -PI / 2), board('SWIMMING POOL', '#1f6f8c', 1024, 160), 5.6, .8, 0, 3.5, 0);
    // ---- the roof: seamed copper outside, boards inside, and a strip of sky along the top ----
    const n = 20, L = hw * 2 + 1.4, under = M('planks', 0xd8a870, 0xb07e48), glazed = i => Math.abs(i - n / 2 + .5) < 1.6;
    for (let i = 0; i < n; i++) {
      const [z0, y0] = arch(i / n), [z1, y1] = arch((i + 1) / n), d = Math.hypot(z1 - z0, y1 - y0), a = -Math.atan2(y1 - y0, z1 - z0), zc = (z0 + z1) / 2, yc = (y0 + y1) / 2;
      if (glazed(i)) { for (const s of [-1, 1]) B(out, (L - 25) / 2, .1, d + .02, copper, s * (12.5 + (L - 25) / 4), yc + .16, zc, 0, a); for (const s of [-1, 1]) B(inn, (L - 26.8) / 2, .06, d + .02, under, s * (12.5 + (L - 26.8) / 4), yc + .06, zc, 0, a); glassP.push([x, yc + .2, z + zc, 25, d, 0, a - PI / 2]); for (let k = 0; k <= 10; k++) B(out, .08, .12, d + .04, white, -12.5 + k * 2.5, yc + .2, zc, 0, a); }
      else { B(out, L, .1, d + .02, copper, 0, yc + .16, zc, 0, a); B(inn, L - .8, .06, d + .02, under, 0, yc + .06, zc, 0, a); for (let k = 0; k <= 42; k++) B(out, .05, .07, d + .02, copperD, -L / 2 + .02 + k * (L - .04) / 42, yc + .24, zc, 0, a); }
      if (glazed(i) !== glazed(i + 1)) B(out, 25.2, .22, .14, copperD, 0, y1 + .2, z1, 0, a);
      for (const s of [-1, 1]) B(out, .12, .34, d + .03, cream, s * L / 2, yc + .08, zc, 0, a);
      for (let k = 0; k <= 8; k++) if (k % 8) B(inn, .22, .42, d + .06, wood(0xb8824c), -hw + k * bw, yc - .2, zc, 0, a);
    }
    for (const s of [-1, 1]) { Cy(out, .1, .1, L, copperD, 0, E + .0, s * (hd + .86), 0, PI / 2); for (let k = 0; k <= 8; k += 2) Cy(out, .055, .055, E, copperD, -hw + k * bw + .42, E / 2, s * (hd + .34)); for (let k = 1; k < 8; k++) { B(inn, .24, .9, .5, wood(0xb8824c), -hw + k * bw, E - .35, s * (hd - .4)); B(inn, .3, .5, .56, plinth, -hw + k * bw, E - .95, s * (hd - .42)); } }
    for (let k = 1; k < 8; k += 1) for (const s of [-1, 1]) { const px = -hw + k * bw; Cy(inn, .012, .012, 1.4, iron, px, 5.7, s * 5.2); Cy(inn, .1, .34, .2, C(0x1f6f8c, .3), px, 4.95, s * 5.2); Sp(inn, .16, glow(0xfff0d0, 1.4), px, 4.86, s * 5.2); HOMES.lamp(inn, px, 4.8, s * 5.2, 0xfff0d0, 5, 9); }
    // ---- the deck and all that stands on it ----
    const X0 = POOL_HOLE.x0 - x, X1 = POOL_HOLE.x1 - x, Z0 = POOL_HOLE.z0 - z, Z1 = POOL_HOLE.z1 - z, a = hw - .15, b = hd - .15, deck = M('tile', 0xfbefd4, 0xd9c8a6), rim = M('tile', 0x2f86a0, 0xdfe8e2);
    const floor = (x0, x1, z0, z1) => { const s = sheet(x1 - x0, z1 - z0, [], .8), o = add(inn, s, deck, (x0 + x1) / 2, .055, z1, 0, -PI / 2); };
    floor(-a, X0, -b, b); floor(X1, a, -b, b); floor(X0, X1, -b, Z0); floor(X0, X1, Z1, b);
    for (const s of [Z0, Z1]) { B(inn, X1 - X0 + .7, .05, .34, rim, (X0 + X1) / 2, .07, s + Math.sign(s) * .17); B(inn, X1 - X0 + 1.5, .02, .16, M('panel', 0xf0f0ea, 0x8a9498), (X0 + X1) / 2, .06, s + Math.sign(s) * .6); } for (const s of [X0, X1]) B(inn, .34, .05, Z1 - Z0, rim, s + Math.sign(s) * .17, .07, 0);
    for (let i = 0; i < 5; i++) { const zz = Z0 + (i + .5) * 2.4, k = grp(inn, X0 - .55, .06, zz); B(k, .62, .42, .62, M('tile', 0xe8efe6, 0x9fc4c8), 0, .21, 0); B(k, .74, .06, .7, C(0x1f6f8c, .5), .04, .46, 0, 0, 0, -.09); To(k, .16, .018, chrome, .3, .28, 0, 0, PI / 2, PI); }
    for (const [px, pz, s] of [[X0 - .1, -3, 1], [X1 + .1, 3, -1]]) { const l = grp(inn, px, .06, pz); for (const rz of [-.32, .32]) Tube(l, [[-s * .55, 0, rz], [-s * .55, .6, rz], [-s * .3, .95, rz], [s * .1, .85, rz], [s * .2, .3, rz], [s * .2, -1.5, rz]], .03, chrome); for (let r = 0; r < 4; r++) B(l, .12, .03, .64, chrome, s * .2, -.3 - r * .3, 0); }
    { const c = grp(inn, 6, .06, -7.6), w = white; solid(inn, 6, -7.6, .42, .45, 2.8); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(c, .07, 2.0, .07, w, sx * .38, .98, sz * .4, 0, -sz * .1, sx * .06); for (let i = 0; i < 5; i++) B(c, .7, .05, .1, w, 0, .3 + i * .34, .5 - i * .035); B(c, .8, .07, .74, oak, 0, 1.98, 0); B(c, .8, .7, .06, C(0xd8402c, .5), 0, 2.4, -.36, 0, -.12); To(c, .3, .08, C(0xf0ece0), .5, 1.3, 0, 0, PI / 2); }
    solid(inn, -11 + 4 * 1.32, -b + .75, 4.5 * 1.32, .72, 2.2); for (let i = 0; i < 9; i++) { const k = grp(inn, -11 + i * 1.32, .06, -b + .75), c0 = C([0xe0604a, 0xf0b840, 0x3f9ab0, 0x5d9f68][i % 4], .5); for (const s of [-1, 1]) B(k, .06, 2.15, 1.35, white, s * .66, 1.08, 0); B(k, 1.14, 1.7, .05, c0, 0, 1.15, .66); for (let q = -4; q <= 4; q++) B(k, .025, 1.7, .02, cream, q * .127, 1.15, .69); Sp(k, .035, brass, .45, 1.1, .72); B(k, 1.36, .07, 1.42, white, 0, 2.18, 0); }
    for (const px of [-9, -4.5, 0, 4.5, 9]) { const k = grp(inn, px, .06, b - .7, PI); solid(inn, px, b - .7, 1.2, .25, .55); for (let i = 0; i < 4; i++) B(k, 2.4, .05, .1, oak, 0, .46, -.18 + i * .12); for (const s of [-1, 1]) B(k, .07, .44, .42, C(0x1f6f8c), s * .95, .22, 0); if (px % 9 === 0) B(k, .5, .1, .34, C(px ? 0xf0b840 : 0xe0604a, .9), .6, .54, 0, .2); }
    { const c = grp(inn, a - .1, 3.72, 0, -PI / 2); Cy(c, .48, .48, .1, C(0x1f6f8c, .3), 0, 0, 0, PI / 2); Cy(c, .42, .42, .13, white, 0, 0, 0, PI / 2); for (let i = 0; i < 12; i++) { const q = i / 12 * PI * 2; B(c, .025, i % 3 ? .05 : .1, .02, iron, Math.sin(q) * .35, Math.cos(q) * .35, .075, 0, 0, -q); } B(c, .03, .22, .02, iron, .05, .08, .08, 0, 0, -.6); B(c, .02, .3, .02, C(0xd8402c), -.08, .11, .085, 0, 0, .6); }
    for (const px of [X0 + 4, X1 - 4]) { for (const s of [Z0 - .9, Z1 + .9]) Cy(inn, .035, .045, 2.6, chrome, px, 1.35, s); Tube(inn, Array.from({ length: 9 }, (_, i) => [px, 2.6 - Math.sin(i / 8 * PI) * .22, Z0 - .9 + i / 8 * (Z1 - Z0 + 1.8)]), .01, white); for (let i = 1; i < 28; i++) { const q = i / 28; add(inn, uvw(new THREE.ConeGeometry(.12, .26, 3)), C([0xe0604a, 0xf6f0e4, 0x3f9ab0, 0xf0b840][i % 4], .7), px, 2.46 - Math.sin(q * PI) * .22, Z0 - .9 + q * (Z1 - Z0 + 1.8), PI / 2, PI); } }
    // the tank, under real water
    const tank = ground('mosaic', `
      vec2 q = p - vec2(${f(x)}, ${f(z)}); c = mix(${col(0x9fdde2)}, ${col(0x7cc8d4)}, ns(floor(p * 10.0))) * lum; float ly = fract((q.y + 6.0) / 2.4) - 0.5; float m = step(abs(ly * 2.4), 0.13) * step(abs(q.x), 8.4); m = max(m, step(abs(ly * 2.4), 0.45) * step(8.15, abs(q.x)) * step(abs(q.x), 8.4)); c = mix(c, ${col(0x1c4f86)} * lum, m);
      vec2 u = p * 1.5; float k = 0.0; for (int i = 0; i < 3; i++) { u += vec2(sin(u.y * 1.7 + uTime * 0.9), cos(u.x * 1.6 - uTime * 0.7)) * 0.55; k += pow(1.0 - abs(sin(u.x * 1.3 + u.y * 1.1 + float(i))), 5.0); } gFlood = 0.10 + 0.55 * k * (1.0 - 0.5 * uNight);`, { rough: .5 });
    const wallM = new THREE.MeshStandardMaterial({ color: 0x86ced8, ...detail('mosaic').set, roughness: .5, emissive: 0x1d5866, emissiveIntensity: .5 }); wallM.userData.nature = true;
    { const W = X1 - X0, D2 = Z1 - Z0; lay(tank, POOL_HOLE.x0, POOL_HOLE.x1, POOL_HOLE.z0, POOL_HOLE.z1, -POOL.depth);
      for (const [px, pz, w, ry] of [[(X0 + X1) / 2, Z0, W, 0], [(X0 + X1) / 2, Z1, W, PI], [X0, 0, D2, PI / 2], [X1, 0, D2, -PI / 2]]) { const g = new THREE.PlaneGeometry(w, POOL.depth + .08), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * w, u.getY(i) * 1.78); const o = new THREE.Mesh(g, wallM); o.position.set(x + px, (.08 - POOL.depth) / 2, z + pz); o.rotation.y = ry; o.userData.nature = true; scene.add(o); } }
    const wm = new THREE.MeshStandardMaterial({ color: 0x35a9c4, transparent: true, opacity: .42, roughness: .06, metalness: 0, normalMap: bake(256, (u, v) => [1, fbm(u, v, 5, 3, 3) + .4 * noise(u, v, 14, 14, 8)], 5).normalMap, envMapIntensity: .55 });
    wm.normalMap.repeat.set(5, 3); wm.normalScale.setScalar(.35); mirrors(wm, x, z); wm.userData.nature = true;
    const w = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0).rotateX(-PI / 2), wm); w.position.set(x, POOL.surface, z); w.userData.nature = true; w.renderOrder = 2; scene.add(w); waterU.push(wm.normalMap);
    // lane ropes: strings of floats
    { const g = new THREE.CylinderGeometry(.065, .065, .1, 10).rotateZ(PI / 2), N2 = Math.floor((X1 - X0) / .14), im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: .35 }), N2 * 4), o = new THREE.Object3D(), c = new THREE.Color(); let k = 0;
      for (let l = 1; l < 5; l++) for (let i = 0; i < N2; i++) { const px = POOL_HOLE.x0 + .07 + i * .14, e = Math.min(i, N2 - i) < 26; o.position.set(px, POOL.surface + .015 + Math.sin(i * .35 + l) * .008, POOL_HOLE.z0 + l * 2.4); o.updateMatrix(); im.setMatrixAt(k, o.matrix); im.setColorAt(k++, c.set(e ? 0xd8402c : Math.floor(i / 6) % 2 ? 0xf6f3ea : [0x2f78c0, 0xf0b840, 0xf0b840, 0x2f78c0][l - 1])); }
      im.userData.nature = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); far.push({ m: im, x, z, reach: [60, 50, 40, 30] }); }
    for (const [px, pz, t2] of [[X0 + 5, Z1 + 1.05, '1.7 m'], [X1 - 5, Z1 + 1.05, '1.7 m']]) { const cv = Object.assign(document.createElement('canvas'), { width: 256, height: 96 }), c = cv.getContext('2d'); c.fillStyle = '#1c4f86'; c.font = 'bold 76px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t2, 128, 52); const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; const o = new THREE.Mesh(new THREE.PlaneGeometry(.9, .34).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -16 })); o.position.set(x + px, .06, z + pz); o.userData.nature = true; scene.add(o); }
    put(out); far.push({ m: put(inn, { hx: hw - .15, hz: hd - .15, y0: 0, h: 9 }, false), x, z, reach: [110, 80, 55, 45] });
    // glass
    const gm = new THREE.MeshStandardMaterial({ color: 0xbfe2ea, transparent: true, opacity: .26, roughness: .08, side: THREE.DoubleSide, depthWrite: false, emissive: 0xffd9a0, emissiveIntensity: 0, envMapIntensity: .8 }); mirrors(gm, x, z); gm.userData.nature = true; panesM.push(gm);
    const pane = (px, py, pz, w2, h2, ry, rx = 0) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w2, h2), gm); o.position.set(px, py, pz); o.rotation.set(rx, ry, 0, 'YXZ'); o.userData.nature = true; scene.add(o); far.push({ m: o, x, z, reach: [110, 80, 55, 45] }); }; for (const q of glassP) pane(...q);
    for (const s of [-1, 1]) { const g = new THREE.CircleGeometry(1, 24, 0, PI), o = new THREE.Mesh(g, gm); o.scale.set(3.9, 2.9, 1); o.position.set(x + s * hw, 4.15, z); o.rotation.y = s * PI / 2; o.userData.nature = true; scene.add(o); }
    // the door hangs on the hinge the game already swings
    for (const c of door.pivot.children) c.visible = false; { const d = new THREE.Group(); for (const zz of [.08, 1.45, 2.82]) B(d, .09, 2.24, .14, white, 0, 1.14, zz); for (const y of [.12, .95, 2.2]) B(d, .09, .16, 2.9, white, 0, y, 1.45); B(d, .05, .7, 2.7, C(0x1f6f8c, .5), 0, .53, 1.45); B(d, .16, .5, .04, brass, 0, 1.2, 2.66); const m = HOMES.meshOf([HOMES.bake(d)]); door.pivot.add(m); const gl = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.2), gm); gl.rotation.y = PI / 2; gl.position.set(0, 1.6, 1.45); gl.userData.nature = true; door.pivot.add(gl); }
  }

  // ==================== the roundabout ====================
  // An apron of setts, a stone wall round a flower bed, and beds in the three paved
  // corners. The road, the kerbs and the lines are in streets.js, the birch in sports.js.
  {
    const { x, z, r, island, wall } = ROUNDABOUT, sett = M('brick', 0x9a8f80, 0x6e6558), soil = M('plaster', 0x5a4230, 0x463322), lawn = M('plaster', 0x4c7d33, 0x628f42);
    const greens = [0x4b7a35, 0x5f8f3f, 0x3e6a2e], posy = [0xe05a4a, 0xf0c44a, 0xf6f0e4, 0xc86ab0];
    // [radius, height] points swept round the middle, from the outside in, textured in metres
    const sweep = (g, pts, m, n = 56) => {
      const P = [], N = [], U = [], I = []; let v = 0;
      for (let k = 0; k < pts.length - 1; k++) {
        const [r0, y0] = pts[k], [r1, y1] = pts[k + 1], l = Math.hypot(r1 - r0, y1 - y0), nr = (y1 - y0) / l, ny = (r0 - r1) / l, base = P.length / 3, len = Math.round((r0 + r1) / 2 * PI * 2);
        for (let i = 0; i <= n; i++) {
          const a = i / n * PI * 2, c = Math.cos(a), s = Math.sin(a);
          P.push(c * r0, y0, s * r0, c * r1, y1, s * r1); N.push(c * nr, ny, s * nr, c * nr, ny, s * nr); U.push(i / n * len, v, i / n * len, v + l);
          if (i < n) { const q = base + i * 2; I.push(q, q + 1, q + 3, q, q + 3, q + 2); }
        }
        v += l;
      }
      const o = new THREE.BufferGeometry();
      o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); o.setIndex(I);
      return add(g, o, m);
    };
    noTufts(x, z, island * 2, island * 2);
    const g = at(x, z), leaves = at(x, z);
    sweep(g, [[island - .2, .12], [island - .2, .14], [wall, .19]], sett);
    sweep(g, [[wall, .1], [wall, .47]], plinth);
    sweep(g, [[wall + .06, .45], [wall + .06, .56], [wall - .32, .56], [wall - .32, .4]], cap);
    sweep(g, [[wall - .3, .46], [2.75, .52]], soil);
    sweep(g, [[2.75, .52], [1.8, .63], [.8, .7], [.05, .72]], lawn);
    // a ring of flowers, thick with leaves, then low clipped bushes, then grass round the tree
    const round = (n, r0, r1, y, size, cols, tilt = .6) => scatter(leaves, n, o => {
      const a = R(PI * 2), q = R(r0, r1); o.position.set(Math.cos(a) * q, y + R(-.05, .07), Math.sin(a) * q); o.rotation.set(R(-tilt, tilt), R(6.28), R(-tilt, tilt)); o.scale.setScalar(size * R(.75, 1.3));
    }, cols);
    round(1500, 2.75, wall - .36, .56, .085, greens);
    for (let i = 0; i < 16; i++) {                       // the flowers in blocks of one colour
      const a = (i + .5) / 16 * PI * 2, c = posy[i % 4];
      scatter(leaves, 62, o => { const b = a + R(-.18, .18), q = R(3.0, wall - .4); o.position.set(Math.cos(b) * q, .68 + R(-.05, .07), Math.sin(b) * q); o.rotation.set(R(-1.5, -.4), R(-1, 1), R(6)); o.scale.setScalar(.065 * R(.8, 1.4)); }, c);
    }
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; HOMES.bush(leaves, Math.cos(a) * 2.45, .72, Math.sin(a) * 2.45, .36, i % 2 ? 0x4b7a35 : 0x5d8a45, 120, .85); }
    round(420, .35, 2.1, .76, .075, [0x4e7f35, 0x6a9c48, 0x5c8f40], .35);
    put(g);
    far.push({ m: put(leaves), x, z, reach: [130, 100, 75, 50] });

    // the corners: a triangle with one side round, following the kerb
    const R1 = r + 2.5, E = r - .35;
    const bed = (k, inset) => {                          // drawn for the corner at +x, +z of k = [sx, sz]
      const s = new THREE.Shape(), rr = R1 + inset, e = E - inset, b = Math.asin(Math.sqrt(rr * rr - e * e) / rr), p = [];
      for (let i = 0; i <= 10; i++) { const a = b + (PI / 2 - b * 2) * i / 10; p.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
      p.push([e, e]);
      p.forEach(([u, v], i) => s[i ? 'lineTo' : 'moveTo'](u * k[0], -v * k[1]));      // laid flat, so z is -y
      return s;
    };
    const slab = (g, s, h, y, m) => add(g, uvw(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-PI / 2)), m, 0, y, 0);
    for (const k of [[-1, -1], [-1, 1], [1, 1]]) {
      const g = at(x, z), leaves = at(x, z), rim = bed(k, 0);
      rim.holes.push(new THREE.Path(bed(k, .14).getPoints()));
      slab(g, rim, .24, .1, cap); slab(g, bed(k, .14), .2, .1, soil);
      const spot = (m = .3) => { for (;;) { const u = R(8, E - m), v = R(8, E - m); if (Math.hypot(u, v) > R1 + m) return [u * k[0], v * k[1]]; } };
      scatter(leaves, 420, o => { const [u, v] = spot(.2); o.position.set(u, .33 + R(.09), v); o.rotation.set(R(-.6, .6), R(6.28), R(-.6, .6)); o.scale.setScalar(R(.06, .11)); }, greens);
      scatter(leaves, 170, o => { const [u, v] = spot(.22); o.position.set(u, .42 + R(.09), v); o.rotation.set(R(-1.5, -.4), R(-1, 1), R(6)); o.scale.setScalar(R(.05, .085)); }, posy);
      HOMES.bush(leaves, k[0] * (E - .75), .55, k[1] * (E - .75), .42, 0x4b7a35, 150, .9);
      put(g); far.push({ m: put(leaves), x: x + k[0] * r, z: z + k[1] * r, reach: [110, 85, 60, 45] });
      for (const [c0, c1, d0, d1] of [[E - 1.7, E, E - 3, E], [E - 3, E, E - 1.7, E]]) {
        const cx = x + k[0] * (c0 + c1) / 2, cz = z + k[1] * (d0 + d1) / 2, hx = (c1 - c0) / 2, hz = (d1 - d0) / 2;
        addObstacle(cx, cz, hx, hz, 0, .34); addPlatform(cx, cz, hx, hz, .34);
      }
    }
  }

  // ==================== the light through the day ====================
  const clock = new THREE.Mesh(new THREE.PlaneGeometry(.01, .01), new THREE.MeshBasicMaterial()); clock.frustumCulled = false; clock.position.y = -5; clock.userData.nature = true; clock.material.userData.nature = true;
  clock.onBeforeRender = () => { ALL.uLite.value = GFX.level > 1 ? 1 : 0; const n = typeof DAY === 'undefined' ? 0 : DAY.night, t = performance.now() / 1000; ALL.uNight.value = n; ALL.uTime.value = t; for (const m of lit) m.emissiveIntensity = n * .22; for (const m of panesM) m.emissiveIntensity = n * .55; for (const q of far) q.m.visible = Math.hypot(q.x - camera.position.x, q.z - camera.position.z) - 28 < q.reach[GFX.level]; if (GOLF.ripple) GOLF.ripple.offset.set(t * .008, t * .011); for (const m of waterU) m.offset.set(t * .012, t * .017); };
  scene.add(clock);
})();
