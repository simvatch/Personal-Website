// homes.js — What the village's homes are made of: textures, lamplight and the kit that builds them
// Part of Na Selo. Files share one global scope and load in order (see index.html).
//
// A home is put together from ordinary three.js shapes, then baked: every shape
// goes into one mesh, with its colours, texture and lamplight stored in the mesh.
// All the homes share one material, so a whole house costs a single draw call.
//   HOMES.bake(root, room)      shapes → one geometry (and the boxes to bump into)
//   HOMES.outside(root)         add shapes to the shared outsides; HOMES.finish() makes the meshes
//   HOMES.inside(root, ...)     a room, drawn only when you are close by
// The furniture is in homes-props.js, the houses themselves in homes-list.js.
'use strict';

const HOMES = (() => {
// ==================== seeded random ====================
let sd = 1;
const seed = n => { sd = (n * 7919 + 13) >>> 0; };
const R = (a = 1, b) => {
  sd = (sd + 0x6D2B79F5) >>> 0;
  let t = sd;
  t = Math.imul(t ^ t >>> 15, t | 1);
  t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  const r = ((t ^ t >>> 14) >>> 0) / 4294967296;
  return b === undefined ? r * a : a + r * (b - a);
};
const pick = a => a[Math.floor(R(a.length))];

// ==================== textures ====================
// Each recipe gives [height, shade, how much of the second colour] at (u, v).
// They are painted in the background while the game loads (a few workers share
// the job), into one stack of textures. This function runs inside the worker,
// so it can use nothing from outside itself.
function paintTextures(names, SZ, given) {
const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const mod = (a, n) => ((a % n) + n) % n;
const sm = t => t * t * (3 - 2 * t);
const vn = (x, y, px, py) => { const i = Math.floor(x), j = Math.floor(y), u = sm(x - i), v = sm(y - j), a = mod(i, px), b = mod(i + 1, px), c = mod(j, py), d = mod(j + 1, py); return (h2(a, c) * (1 - u) + h2(b, c) * u) * (1 - v) + (h2(a, d) * (1 - u) + h2(b, d) * u) * v; };
const fbm = (u, v, f, fy = f, o = 4) => { let s = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { s += a * vn(u * f + i * 17, v * fy + i * 31, f, fy); t += a; a *= .5; f *= 2; fy *= 2; } return s / t; };
const step = (a, b, x) => sm(Math.min(1, Math.max(0, (x - a) / (b - a))));
// each returns [height, shade, mix to 2nd colour]; u,v tile over 0..1
const worley = (u, v, nx, ny) => { const x = u * nx, y = v * ny, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9, id = 0; for (let q = -1; q < 2; q++) for (let r = -1; r < 2; r++) { const ci = mod(i + q, nx), cj = mod(j + r, ny); const dx = i + q + .15 + .7 * h2(ci, cj) - x, dy = j + r + .15 + .7 * h2(ci + 50, cj) - y, d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; id = h2(ci + 9, cj + 5); } else if (d < b) b = d; } return [a, b, id]; };
const cell = (u, v, nx, ny, off, gap, asp) => { const j = Math.floor(v * ny), x = u * nx + (j % 2) * off, i = Math.floor(x), fx = x - i, fy = v * ny - j; const e = Math.min(Math.min(fx, 1 - fx) * asp, Math.min(fy, 1 - fy)); return [step(gap * .4, gap, e), h2(mod(i, nx), j), fx, fy]; };
const K = {
  plaster: (u, v) => { const a = fbm(u, v, 3), b = fbm(u, v, 14, 14, 4), c = fbm(u + .3, v, 5, 5, 3); return [b * .7 + a * .6, .9 + .2 * a - .1 * (1 - b), step(.55, .8, c) * .5]; },
  paint: (u, v) => { const b = fbm(u, v, 24, 24, 3); return [b * .3, .97 + .05 * b, 0]; },
  brick: (u, v) => { const [e, r] = cell(u, v, 6, 16, .5, .13, 2.6), n = fbm(u, v, 30, 30, 3); return [e * .8 + n * .3, (e ? .68 + .5 * r : 1) * (.85 + .3 * n), 1 - e]; },
  stone: (u, v) => { const w = fbm(u, v, 6) * .06, [a, b, id] = worley(u + w, v + w, 5, 8), e = step(.03, .17, b - a), n = fbm(u, v, 16, 16, 4); return [e * (.8 + .3 * (1 - a)) + n * .4, (.62 + .5 * id) * (.75 + .5 * n) * (.75 + .25 * e), (1 - e) * .8]; },
  boards: (u, v) => { const ny = 8, j = Math.floor(v * ny), f = v * ny - j, n = fbm(u, v, 4, 64, 3), r = h2(j, 3); return [(1 - f) * .9 + n * .25, (.86 + .14 * r) * (.82 + .3 * n) * (f > .94 ? .5 : 1), 0]; },
  planks: (u, v) => { const ny = 6, j = Math.floor(v * ny), f = v * ny - j, x = u * 2 + h2(j, 7) * 2, i = Math.floor(x), r = h2(mod(i, 2), j + 40), e = step(0, .05, Math.min(f, 1 - f)) * step(0, .008, Math.min(x - i, 1 - x + i)), n = fbm(u + r, v, 5, 70, 4), k = fbm(u, v + r, 3, 12, 2); return [e * .8 + n * .22, (.72 + .4 * r) * (.75 + .45 * n) * (.45 + .55 * e), step(.6, .9, k) * .3]; },
  herring: (u, v) => { const N = 16, x = Math.floor(u * N), y = Math.floor(v * N), t = mod(x + y, 8), horiz = t < 4; const X = u * N, Y = v * N; let e, r, n; if (mod(x - y, 8) < 4) { const s = mod(x - y, 8); e = Math.min(Y - y, 1 - Y + y, X - x + s, 4 - (X - x + s)); r = h2(mod(x - s, N), y); n = fbm(u, v, 8, 64, 3); } else { const s = mod(y - x - 1, 8); e = Math.min(X - x, 1 - X + x, Y - y + s, 4 - (Y - y + s)); r = h2(x + 99, mod(y - s, N)); n = fbm(u, v, 64, 8, 3); } e = step(0, .09, e); return [e * .6 + n * .15, (.72 + .42 * r) * (.8 + .35 * n) * (.5 + .5 * e), 0]; },
  flag: (u, v) => { const j = Math.floor(v * 4), nx = 3, [e, r] = cell(u, v, nx, 4, .37, .05, 1.2), n = fbm(u, v, 10, 10, 5); return [e * .7 + n * .3, (.72 + .35 * r) * (.75 + .45 * n), (1 - e) * .6]; },
  tile: (u, v) => { const [e, r] = cell(u, v, 4, 4, 0, .035, 1), n = fbm(u, v, 12); return [e * .7 + n * .08, (.84 + .22 * r) * (.92 + .15 * n), (1 - e)]; },
  check: (u, v) => { const [e, r] = cell(u, v, 4, 4, 0, .03, 1), c = (Math.floor(u * 4) + Math.floor(v * 4)) % 2, n = fbm(u, v, 9); return [e * .7 + n * .08, (.88 + .15 * r) * (.88 + .2 * n) * (.6 + .4 * e), c]; },
  pantile: (u, v) => { const nx = 8, x = u * nx, i = Math.floor(x), f = x - i, j = Math.floor(v * 8), r = h2(i, j + 60), n = fbm(u, v, 20, 20, 3), w = Math.sin(f * Math.PI); return [w * 1.6 + n * .2, (.66 + .5 * r) * (.62 + .45 * w) * (.85 + .3 * n), step(.6, .85, fbm(u, v, 5)) * .55]; },
  slate: (u, v) => { const j = Math.floor(v * 8), x = u * 10 + (j % 2) * .5, i = Math.floor(x), f = x - i, r = h2(mod(i, 10), j), e = step(0, .06, Math.min(f, 1 - f)), n = fbm(u, v, 18, 18, 4); return [e * .8 + r * .4 + n * .25, (.6 + .55 * r) * (.78 + .4 * n) * (.4 + .6 * e), step(.6, .8, fbm(u + .4, v, 6)) * .4]; },
  shingle: (u, v) => { const j = Math.floor(v * 8), x = u * 13 + h2(j, 1) * 3, i = Math.floor(x), f = x - i, r = h2(mod(i, 13), j), e = step(0, .1, Math.min(f, 1 - f)), n = fbm(u, v, 80, 6, 3); return [e * .8 + r * .4 + n * .3, (.6 + .55 * r) * (.7 + .55 * n) * (.4 + .6 * e), 0]; },
  thatch: (u, v) => { const n = fbm(u, v, 90, 7, 3), m = fbm(u, v, 6); return [n * 1.5, (.45 + .85 * n) * (.8 + .35 * m), m * .4]; },
  grain: (u, v) => { const w = fbm(u, v, 2, 8, 3), n = fbm(u, v + w * .15, 4, 50, 4), l = .5 + .5 * Math.sin((v * 9 + w * 2.2) * 6.283); return [n * .4 + l * .1, .7 + .36 * n + .12 * l, 0]; },
  weave: (u, v) => { const a = Math.sin(u * 6.283 * 32), b = Math.sin(v * 6.283 * 32), n = fbm(u, v, 8); return [(a * b * .5 + .5) * .8, .84 + .12 * a * b + .12 * n, 0]; },
  plaid: (u, v) => { const f = x => (mod(x * 4, 1) < .4 ? .5 : 0) + (Math.abs(mod(x * 4, 1) - .7) < .03 ? .3 : 0), a = Math.sin(u * 402) * Math.sin(v * 402); return [a * .3 + .5, .92 + .08 * a, Math.min(1, f(u) + f(v))]; },
  patch: (u, v) => { const i = Math.floor(u * 6), j = Math.floor(v * 6), r = h2(i, j + 3), fx = u * 6 - i, fy = v * 6 - j, e = Math.min(fx, 1 - fx, fy, 1 - fy); const p = r < .3 ? (Math.hypot(fx - .5, fy - .5) < .25 ? 1 : 0) : r < .6 ? (Math.abs(fx - .5) + Math.abs(fy - .5) < .33 ? 1 : 0) : r < .8 ? (mod(fx * 4, 1) < .5 ? 1 : 0) : .5; return [step(0, .12, e), .8 + .3 * h2(j, i), p]; },
  stripe: (u, v) => { const f = mod(u * 8, 1), n = fbm(u, v, 30, 30, 2); return [n * .15, .95 + .07 * n, f < .5 ? 0 : (f > .56 && f < .94 ? .75 : .2)]; },
  dots: (u, v) => { const x = u * 8, y = v * 8, s = Math.floor(y) % 2 * .5, d = Math.hypot(mod(x + s, 1) - .5, mod(y, 1) - .5); return [0, .97 + .05 * fbm(u, v, 20), 1 - step(.1, .15, d)]; },
  floral: (u, v) => { let m = 0; for (const [ox, oy, k] of [[0, 0, 1], [.5, .5, .8]]) { const x = mod(u * 4 + ox, 1) - .5, y = mod(v * 4 + oy, 1) - .5, r = Math.hypot(x, y), a = Math.atan2(y, x); const pet = .13 + .06 * Math.cos(a * 5); if (r < pet && r > .035) m = k; const lx = x - .2 * Math.sin(y * 7), leaf = Math.abs(lx) < .012 || Math.hypot((Math.abs(x) - .2) * 1.2, (y + .28 - Math.abs(x) * .4) * 3) < .11; if (leaf && r > pet) m = Math.max(m, .45); } return [0, .96 + .06 * fbm(u, v, 20), m]; },
  trellis: (u, v) => { const x = u * 6, y = v * 6, a = Math.abs(mod(x + y, 1) - .5), b = Math.abs(mod(x - y, 1) - .5); const l = Math.max(step(.44, .47, a), step(.44, .47, b)), c = Math.hypot(mod(x + y + .5, 1) - .0, 0); return [0, .97 + .04 * fbm(u, v, 20), l * .8]; },
  panel: (u, v) => { const f = mod(u * 8, 1), e = step(0, .06, Math.min(f, 1 - f)); return [e, .7 + .3 * e, 0]; },
  kilim: (u, v) => { const x = Math.abs(mod(u * 3, 1) - .5) * 2, y = Math.abs(mod(v * 3, 1) - .5) * 2, q = z => Math.floor(z * 10) / 10, d = q(x) + q(y), b = Math.sin(v * 700) * .5 + .5; return [b * .5, .85 + .15 * b, d < .35 ? 1 : d < .6 ? 0 : d < .85 ? .8 : d < 1.15 ? .2 : d < 1.4 ? 1 : 0]; },
  louvre: (u, v) => { const f = mod(v * 12, 1); return [(1 - f) * 1.2, f > .86 ? .45 : .82 + .22 * f, 0]; }
};

const TS = { plaster: [3, 2.2], paint: [1, .6], brick: [1.3, 3], stone: [2.2, 5], boards: [1.4, 5], planks: [1.3, 2.4], herring: [1.6, 2], flag: [2.6, 3], tile: [1.2, 3], check: [1.8, 2.5], pantile: [2, 7], slate: [2.2, 4], shingle: [2, 5], thatch: [1.6, 6], grain: [1, 1.2], weave: [.35, 1.6], plaid: [.7, 1], patch: [1.3, 4], stripe: [1.2, .4], dots: [1, .1], floral: [1, .1], trellis: [1, .1], panel: [1, 4], kilim: [1.2, 1.5], louvre: [1, 5] };
  if (!names) return { names: Object.keys(K), sizes: Object.fromEntries(Object.entries(TS).map(([k, v]) => [k, v[0]])) };
  return names.map(k => {
    const f = new Float32Array(SZ * SZ * 3), px = new Uint8Array(SZ * SZ * 4), s = TS[k][1] * SZ / 512;
    for (let y = 0; y < SZ; y++) for (let x = 0; x < SZ; x++) f.set(K[k](x / SZ, (y + .5) / SZ), (y * SZ + x) * 3);
    const H = (x, y) => f[(mod(y, SZ) * SZ + mod(x, SZ)) * 3];
    for (let y = 0; y < SZ; y++) for (let x = 0; x < SZ; x++) {
      const dx = (H(x - 1, y) - H(x + 1, y)) * s, dy = (H(x, y - 1) - H(x, y + 1)) * s, l = 1 / Math.hypot(dx, dy, 1), i = y * SZ + x;
      px[i * 4] = Math.min(255, f[i * 3 + 1] / 1.35 * 255);
      px[i * 4 + 1] = Math.min(255, Math.max(0, f[i * 3 + 2] * 255));
      px[i * 4 + 2] = dx * l * 127 + 128;
      px[i * 4 + 3] = dy * l * 127 + 128;
    }
    return px;
  });
}
const { names: KINDS, sizes: SIZE } = paintTextures();
const LAYER = Object.fromEntries(KINDS.map((k, i) => [k, i + 1]));      // layer 0 is plain paint
const SZ = matchMedia('(pointer: coarse)').matches || navigator.deviceMemory <= 4 ? 256 : 512;
const stack = (() => {
  const n = KINDS.length + 1, one = SZ * SZ * 4, data = new Uint8Array(one * n);
  for (let i = 0; i < data.length; i += 4) { data[i] = 189; data[i + 2] = data[i + 3] = 128; }
  const t = new THREE.DataArrayTexture(data, SZ, SZ, n);
  t.format = THREE.RGBAFormat;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  let left = KINDS.length;
  const put = (names, list) => {
    names.forEach((k, i) => data.set(list[i], LAYER[k] * one));
    if ((left -= names.length) === 0) { t.needsUpdate = true; HOMES.painted = true; }
  };
  const here = names => names.forEach((k, i) => setTimeout(() => put([k], paintTextures([k], SZ)), i));
  const share = Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 1));
  for (let w = 0; w < share; w++) {
    const names = KINDS.filter((k, i) => i % share === w);
    try {
      const url = URL.createObjectURL(new Blob([`${paintTextures};onmessage=e=>{const r=paintTextures(...e.data);postMessage(r,r.map(p=>p.buffer));}`]));
      const worker = new Worker(url), done = () => { worker.terminate(); URL.revokeObjectURL(url); };
      worker.onmessage = e => { put(names, e.data); done(); };
      worker.onerror = e => { e.preventDefault(); done(); here(names); };
      worker.postMessage([names, SZ]);
    } catch (e) { here(names); }
  }
  return t;
})();

// ==================== the one material ====================
const SHADE_IN = { homeTex: { value: stack }, homeNight: { value: 0 }, homeBumps: { value: 1 } };
const material = new THREE.MeshLambertMaterial();
material.userData.nature = true;                 // painted by its own shader, so never merged (see perf.js)
material.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, SHADE_IN);
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', `#include <common>
      attribute vec4 cA; attribute vec4 cB; attribute vec4 lit;
      varying vec2 vTile; varying vec4 vA; varying vec4 vB; varying vec4 vLit; varying float vLayer;`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vTile = uv; vA = cA; vB = cB; vLit = lit; vLayer = floor(cA.a * 255.0 + 0.5);`)
    // looked up in the shadow map from just off the surface, so that a wall does not shade itself
    .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
      #ifdef USE_SHADOWMAP
        worldPosition.xyz += normalize(mat3(modelMatrix) * objectNormal) * 0.14;
      #endif`);
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>
      uniform sampler2DArray homeTex; uniform float homeNight, homeBumps;
      varying vec2 vTile; varying vec4 vA; varying vec4 vB; varying vec4 vLit; varying float vLayer;`)
    .replace('#include <map_fragment>', `
      vec4 weave = texture(homeTex, vec3(vTile, vLayer));
      diffuseColor.rgb = pow(mix(vA.rgb, vB.rgb, weave.g) * weave.r * 1.35, vec3(2.2));`)
    .replace('#include <normal_fragment_maps>', `
      if (homeBumps > 0.5) {                         // the bumps: only close by, where they show
        float close = 1.0 - smoothstep(12.0, 38.0, length(vViewPosition));
        vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition);
        vec2 s0 = dFdx(vTile), s1 = dFdy(vTile);
        vec3 a = cross(q1, normal), b = cross(normal, q0);
        vec3 tx = a * s0.x + b * s1.x, ty = a * s0.y + b * s1.y;
        float most = max(dot(tx, tx), dot(ty, ty)), k = most == 0.0 ? 0.0 : inversesqrt(most);
        vec2 lean = (weave.ba * 2.0 - 1.0) * close * step(0.5, vLayer);
        normal = normalize(normal * sqrt(max(0.05, 1.0 - dot(lean, lean))) + (tx * lean.x + ty * lean.y) * k);
      }`)
    .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;', `
      // vLit: lamplight, how open to the sky, glow, indoors
      vec3 direct = reflectedLight.directDiffuse;
      #if NUM_DIR_LIGHT_SHADOWS == 0
        direct *= 1.0 - vLit.w;                    // with shadows off the sun would shine through the roof
      #endif
      vec3 outgoingLight = direct + reflectedLight.indirectDiffuse * vLit.y * mix(1.0, 0.62, vLit.w)
        + diffuseColor.rgb * vec3(1.0, 0.77, 0.5) * vLit.x * 1.5;
      float glow = vLit.z < 0.5 ? vLit.z * 2.0 : (vLit.z * 2.0 - 1.0) * (0.25 + homeNight * 1.2);
      outgoingLight += diffuseColor.rgb * glow * 1.6;
      if (vB.a > 0.02) {                           // polish: a soft picture of the room or the sky
        vec3 to = reflect(-normalize(vViewPosition), normal);
        float up = dot(to, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
        float shine = smoothstep(0.15, 0.95, up) + 0.6 * smoothstep(0.55, 0.62, up);
        outgoingLight = mix(outgoingLight, outgoingLight * (0.55 + 1.5 * shine), vB.a);
      }`);
};
material.customProgramCacheKey = () => 'homes';

// Descriptions of a surface: baking turns them into colours in the mesh.
// k: texture, a and b: its two colours, gloss, glow, two: seen from both sides
const seenM = new Map();
const keep = (key, make) => seenM.get(key) || seenM.set(key, make()).get(key);
const M = (k, a, b = a, o = {}) => keep([k, a, b, o.roughness, o.side].join(), () =>
  ({ k, a, b, gloss: o.roughness < .3 ? .4 : o.roughness < .6 ? .14 : 0, two: o.side === THREE.DoubleSide }));
const C = (a, rough = .6, o = {}) => keep(['c', a, rough, o.metalness, o.emissive, o.emissiveIntensity, o.side, o.night].join(), () =>
  ({ k: '', a: o.emissive !== undefined && !a ? o.emissive : a, b: a, two: o.side === THREE.DoubleSide,
     gloss: o.metalness > .5 ? .85 : rough < .16 ? .6 : rough < .35 ? .4 : rough < .5 ? .15 : 0,
     glow: o.night ? 1 : o.emissive === undefined ? 0 : a ? Math.min(.3, (o.emissiveIntensity ?? 1) * .3) : .49 }));
const glow = (c, i = 2) => C(0, 1, { emissive: c, emissiveIntensity: i });
const wood = c => M('grain', c, c, { roughness: .62 });
const cloth = (c, k = 'weave', c2 = c) => M(k, c, c2);
const metal = (c = 0x55585c, r = .35) => C(c, r, { metalness: .85 });

// ==================== shapes ====================
// Texture coordinates in metres, along whichever way a face points
function uvw(geo, big = 'x', jit = true) {
  const p = geo.attributes.position, n = geo.attributes.normal, u = new Float32Array(p.count * 2), ox = jit ? R(5) : 0, oy = jit ? R(5) : 0;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)), c = Math.abs(n.getZ(i));
    let s, t;
    if (b >= a && b >= c) [s, t] = big == 'z' ? [z, x] : [x, -z];
    else if (a > c) [s, t] = big == 'y' ? [y, z] : [z, y];
    else [s, t] = big == 'y' ? [y, x] : [x, y];
    u[i * 2] = s + ox;
    u[i * 2 + 1] = t + oy;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(u, 2));
  return geo;
}
function add(g, geo, m, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz, 'YXZ');
  g.add(o);
  return o;
}
// A box with its edges planed off: the corner points keep the way their own
// side faces, so the light rolls round the edge. 24 points, 44 triangles.
// They are made by the thousand and all joined up alike, so that is worked out only once.
const boxPlan = (() => {
  const S = [], F = [], N = [], I = [], at = new Map();        // S: which way each point lies; F: the axis its side faces
  for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) {
    const u = (ax + 1) % 3, v = (ax + 2) % 3, base = F.length;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const n = [0, 0, 0], c = [0, 0, 0];
      n[ax] = s; c[ax] = s; c[u] = a; c[v] = b;
      at.set(ax + ':' + c, F.length);
      S.push(...c); N.push(...n); F.push(ax);
    }
    I.push(...(s > 0 ? [base, base + 1, base + 2, base, base + 2, base + 3] : [base, base + 2, base + 1, base, base + 3, base + 2]));
  }
  const square = new Uint16Array(I);
  // the slopes between them, tried out on a plain cube
  const P = S.map((c, i) => c * (i % 3 === F[i / 3 | 0] ? 1 : .8));
  const tri = (a, b, c) => {                     // wound to face outwards
    const v = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], [A, B, D] = [v(a), v(b), v(c)];
    const e = B.map((q, i) => q - A[i]), f = D.map((q, i) => q - A[i]);
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const m = [0, 1, 2].reduce((t, i) => t + n[i] * (N[a * 3 + i] + N[b * 3 + i] + N[c * 3 + i]), 0);
    I.push(a, ...(m >= 0 ? [b, c] : [c, b]));
  };
  for (let ax = 0; ax < 3; ax++) for (const a of [-1, 1]) for (const b of [-1, 1]) {   // the twelve edges
    const u = (ax + 1) % 3, v = (ax + 2) % 3, c = e => { const q = [0, 0, 0]; q[ax] = e; q[u] = a; q[v] = b; return q; };
    const [p, q, s, t] = [at.get(u + ':' + c(-1)), at.get(u + ':' + c(1)), at.get(v + ':' + c(1)), at.get(v + ':' + c(-1))];
    tri(p, q, s); tri(p, s, t);
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) tri(...[0, 1, 2].map(ax => at.get(ax + ':' + [a, b, c])));
  return { S, F, normal: new THREE.BufferAttribute(new Float32Array(N), 3), square: new THREE.BufferAttribute(square, 1), soft: new THREE.BufferAttribute(new Uint16Array(I), 1) };
})();
function softBox(w, h, d, r) {
  const P = new Float32Array(72), { S, F } = boxPlan;
  for (let i = 0; i < 24; i++) {
    const f = F[i];
    P[i * 3] = S[i * 3] * (w / 2 - (f === 0 ? 0 : r)); P[i * 3 + 1] = S[i * 3 + 1] * (h / 2 - (f === 1 ? 0 : r)); P[i * 3 + 2] = S[i * 3 + 2] * (d / 2 - (f === 2 ? 0 : r));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  geo.setAttribute('normal', boxPlan.normal);
  geo.setIndex(r > 0 ? boxPlan.soft : boxPlan.square);
  return geo;
}
// box, centred like fbox, with softened edges (tiny ones are left square)
let sharp = false;                               // outdoors, thin things are left square: nobody sees the edge
function B(g, w, h, d, m, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, r = .012) {
  const big = h >= w && h >= d ? 'y' : d > w ? 'z' : 'x', q = Math.min(r, w * .45, h * .45, d * .45);
  return add(g, uvw(softBox(w, h, d, Math.min(w, h, d) < (sharp ? .16 : .042) || Math.max(w, h, d) < .28 ? 0 : q), big), m, x, y, z, ry, rx, rz);
}
// hard edged, its texture running on from one to the next
const Bn = (g, w, h, d, m, x, y, z, ry = 0) => add(g, uvw(softBox(w, h, d, 0), 'x', false), m, x, y, z, ry);
const sides = r => sharp && r < .1 ? (r < .03 ? 4 : 6) : r < .012 ? 4 : r < .025 ? 5 : r < .07 ? 7 : r < .16 ? 10 : r < .4 ? 16 : 24;
const Cy = (g, a, b, h, m, x = 0, y = 0, z = 0, rx = 0, rz = 0) =>
  add(g, uvw(new THREE.CylinderGeometry(a, b, h, sides(Math.max(a, b))), 'y'), m, x, y, z, 0, rx, rz);
const Sp = (g, r, m, x, y, z, sx = 1, sy = 1, sz = 1) => {
  const n = r < .03 ? 5 : r < .1 ? 8 : r < .3 ? 12 : 16, o = add(g, uvw(new THREE.SphereGeometry(r, n, Math.ceil(n * .65))), m, x, y, z);
  o.scale.set(sx, sy, sz);
  return o;
};
const La = (g, pts, m, x = 0, y = 0, z = 0) =>
  add(g, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), Math.max(8, sides(Math.max(...pts.map(p => p[0]))))), m, x, y, z);
const To = (g, r, t, m, x, y, z, rx = 0, ry = 0, arc = 6.283) =>
  add(g, new THREE.TorusGeometry(r, t, t < .012 ? 4 : 6, Math.max(5, Math.ceil((r < .06 ? 8 : r < .2 ? 12 : 20) * arc / 6.283)), arc), m, x, y, z, ry, rx);
const Tube = (g, pts, r, m) =>
  add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), pts.length * 3, r, r < .01 ? 4 : 5), m);
function grp(g, x = 0, y = 0, z = 0, ry = 0, s = 1) {
  const o = new THREE.Group();
  o.position.set(x, y, z);
  o.rotation.y = ry;
  o.scale.setScalar(s);
  g.add(o);
  return o;
}
// Not a real light: baking works out what it would shine on
function lamp(g, x, y, z, c, i = 6, dist = 9, main = false) {
  const o = new THREE.Object3D();
  o.position.set(x, y, z);
  o.shines = { i, main };
  g.add(o);
  return o;
}
// A flat wall facing +z with holes in it, cut into squares so that lamplight can vary across it
function sheet(L, h, holes = [], step = .5) {
  const cut = (a, b, edges) => {
    const s = [...new Set([a, b, ...edges.filter(e => e > a && e < b)])].sort((p, q) => p - q), out = [];
    s.forEach((v, i) => { if (!i) return out.push(v); const n = Math.max(1, Math.ceil((v - s[i - 1]) / step - .01)); for (let k = 1; k <= n; k++) out.push(s[i - 1] + (v - s[i - 1]) * k / n); });
    return out;
  };
  const xs = cut(-L / 2, L / 2, holes.flatMap(o => [o.x - o.w / 2, o.x + o.w / 2])), ys = cut(0, h, holes.flatMap(o => [o.y - o.h / 2, o.y + o.h / 2]));
  const P = [], N = [], U = [], I = [], nx = xs.length;
  for (const y of ys) for (const x of xs) { P.push(x, y, 0); N.push(0, 0, 1); U.push(x, y); }
  for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2;
    if (holes.some(o => Math.abs(cx - o.x) < o.w / 2 && Math.abs(cy - o.y) < o.h / 2)) continue;
    const a = j * nx + i;
    I.push(a, a + 1, a + nx + 1, a, a + nx + 1, a + nx);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  geo.setIndex(I);
  return geo;
}
// A flat picture out of coloured quads: [[x0, y0, x1, y1, x2, y2, x3, y3, colour below, colour above], ...]
function paint(g, quads, x = 0, y = 0, z = 0) {
  const P = [], N = [], T = [], I = [], c = new THREE.Color();
  for (const q of quads) {
    const at = P.length / 3;
    for (let i = 0; i < 4; i++) {
      P.push(q[i * 2], q[i * 2 + 1], (q[10] || 0) * .001);
      N.push(0, 0, 1);
      c.set(i < 2 ? q[8] : q[9] ?? q[8]).convertLinearToSRGB();
      T.push(c.r, c.g, c.b);
    }
    I.push(at, at + 1, at + 2, at, at + 2, at + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('tint', new THREE.Float32BufferAttribute(T, 3));
  geo.setIndex(I);
  return add(g, geo, C(0xffffff), x, y, z);
}

// ---------- leaves ----------
const leafM = C(0xffffff, .75);
// n leaves; fn(o, i) says where each one goes
function scatter(g, n, fn, col) {
  const o = new THREE.Object3D(), c = new THREE.Color(), hsl = {}, v = new THREE.Vector3(), nm = new THREE.Matrix3(), P = [], N = [], T = [], I = [];
  const pts = [[0, -1, 0], [.62, .1, 0], [0, 1, 0], [-.62, .1, 0]], nor = [[0, 0, 1], [.5, 0, .85], [0, .3, 1], [-.5, 0, .85]];
  for (let i = 0; i < n; i++) {
    o.scale.setScalar(1);
    fn(o, i);
    o.updateMatrix();
    nm.getNormalMatrix(o.matrix);
    c.set(Array.isArray(col) ? pick(col) : col).getHSL(hsl);
    c.setHSL(hsl.h + R(-.02, .02), Math.min(1, Math.max(0, hsl.s + R(-.08, .08))), Math.min(1, Math.max(0, hsl.l + R(-.06, .06)))).convertLinearToSRGB();
    const at = P.length / 3;
    for (let k = 0; k < 4; k++) {
      P.push(...v.set(...pts[k]).applyMatrix4(o.matrix).toArray());
      v.set(...nor[k]).applyMatrix3(nm).normalize();
      N.push(v.x, Math.max(v.y, -.1) + .25, v.z);
      T.push(c.r, c.g, c.b);
    }
    I.push(at, at + 1, at + 2, at, at + 2, at + 3, at, at + 2, at + 1, at, at + 3, at + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('tint', new THREE.Float32BufferAttribute(T, 3));
  geo.setIndex(I);
  return add(g, geo, leafM);
}
function bush(g, x, y, z, r, col = 0x4b7a35, n = 110, sy = 1) {
  const core = Sp(g, r * .88, C(0x2f5226, 1), x, y, z, 1, sy, 1);
  core.geometry = new THREE.SphereGeometry(r * .88, 8, 5);   // the leaves hide it
  core.kind = 'near';                             // and it is there before they are
  const v = new THREE.Vector3(), s = r * .27;
  return scatter(g, n, o => {
    v.set(R(-1, 1), R(-1, 1), R(-1, 1)).normalize();
    const k = r * R(.84, 1.06);
    o.position.set(x + v.x * k, y + v.y * k * sy, z + v.z * k);
    o.lookAt(o.position.x + v.x + R(-.7, .7), o.position.y + v.y + R(-.3, .9), o.position.z + v.z + R(-.7, .7));
    o.rotateZ(R(6));
    o.scale.setScalar(s * R(.7, 1.3));
  }, col);
}
const flowers = (g, n, bx, by, bz, wx, wy, wz, cols, s = .045) => scatter(g, n, o => {
  o.position.set(bx + R(-wx, wx), by + R(-wy, wy), bz + R(-wz, wz));
  o.rotation.set(R(-1, .3), R(-1, 1), R(6));
  o.scale.setScalar(s * R(.8, 1.4));
}, cols);

// ==================== baking ====================
const byte = v => Math.max(0, Math.min(255, Math.round(v * 255)));
// Everything under `root` (in its own coordinates) as one lot of arrays.
// room: { hx, hz, y0, h } works out the lamplight and the dim corners of a room.
// Groups marked `solid` come back as boxes to bump into.
// Outdoors, `part` picks which shapes: 'far' (only drawn from far off), 'basic' (always),
// 'mid' (always, but it throws no shadow), 'near' (all the rest), or 'tiny' (leaves and other
// small things). Whatever gives a house its outline or colour has to be in one of the first three.
const GRAIN = .5;                                // anything shorter than this is tiny
const longest = (o, box) => {
  if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
  box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
  return Math.max(box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z);
};
const CHEAP = 132;                               // corners in a softened box: no more than that is always drawn
function bake(root, room, part) {
  root.updateMatrixWorld(true);
  const list = [], lamps = [], solids = [], v = new THREE.Vector3(), box = new THREE.Box3();
  let nv = 0, ni = 0;
  (function walk(o, solid, kind) {
    kind = o.kind || kind;
    if (o.solid) solids.push(solid = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, y0: 1e9, y1: -1e9 });
    if (o.shines) lamps.push({ ...o.shines, p: new THREE.Vector3().setFromMatrixPosition(o.matrixWorld) });
    if (o.isMesh && part && !kind) {
      kind = o.material === leafM || longest(o, box) < GRAIN ? 'tiny'
        : (o.geometry.index || o.geometry.attributes.position).count <= CHEAP ? 'mid' : 'near';
    }
    if (o.isMesh && (!part || kind === part)) {
      const g = o.geometry;
      list.push([o, solid]);
      nv += g.attributes.position.count;
      ni += (g.index ? g.index.count : g.attributes.position.count);
      if (o.material.two) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    }
    for (const c of o.children) walk(c, solid, kind);
  })(root, null, null);
  // what is big enough to throw a shadow across the floor and walls
  const shades = [];
  if (room) for (const [o] of list) {
    if (o.isSheet) continue;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    const s = [box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z].sort((a, b) => a - b);
    if (s[1] > .3 && box.min.y > room.y0 - .02 && box.max.y - box.min.y > .015) shades.push([box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, box.max.z]);
  }
  const blocked = (p, q) => {
    for (const s of shades) {
      let a = 0, b = .97;
      for (let k = 0; k < 3; k++) {
        const o = k === 0 ? p.x : k === 1 ? p.y : p.z, d = (k === 0 ? q.x : k === 1 ? q.y : q.z) - o;
        if (Math.abs(d) < 1e-6) { if (o < s[k] || o > s[k + 3]) { a = 2; break; } continue; }
        let t0 = (s[k] - o) / d, t1 = (s[k + 3] - o) / d;
        if (t0 > t1) [t0, t1] = [t1, t0];
        if (t0 > a) a = t0;
        if (t1 < b) b = t1;
        if (a > b) break;
      }
      if (a <= b && b > .03) return true;
    }
    return false;
  };
  const P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), U = new Float32Array(nv * 2);
  const A = new Uint8Array(nv * 4), D = new Uint8Array(nv * 4), L = new Uint8Array(nv * 4), I = new Uint32Array(ni);
  const nm = new THREE.Matrix3(), n = new THREE.Vector3(), to = new THREE.Vector3();
  let at = 0, ii = 0;
  for (const [o, solid] of list) {
    const g = o.geometry, m = o.material, p = g.attributes.position, gn = g.attributes.normal, uv = g.attributes.uv, tint = g.attributes.tint;
    const layer = LAYER[m.k] || 0, size = SIZE[m.k] || 1, turned = o.matrixWorld.determinant() < 0, flat = o.isSheet;
    const ca = [m.a >> 16, m.a >> 8 & 255, m.a & 255], cb = [m.b >> 16, m.b >> 8 & 255, m.b & 255];
    nm.getNormalMatrix(o.matrixWorld);
    for (let side = 0; side < (m.two ? 2 : 1); side++) {
      for (let i = 0; i < p.count; i++, at++) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
        n.fromBufferAttribute(gn, i).applyMatrix3(nm).normalize();
        if (side) n.negate();
        P[at * 3] = v.x; P[at * 3 + 1] = v.y; P[at * 3 + 2] = v.z;
        N[at * 4] = n.x * 127; N[at * 4 + 1] = n.y * 127; N[at * 4 + 2] = n.z * 127;
        if (uv && layer) { U[at * 2] = uv.getX(i) / size; U[at * 2 + 1] = uv.getY(i) / size; }
        for (let k = 0; k < 3; k++) { A[at * 4 + k] = tint ? byte(tint.array[i * 3 + k]) : ca[k]; D[at * 4 + k] = tint ? A[at * 4 + k] : cb[k]; }
        A[at * 4 + 3] = layer;
        D[at * 4 + 3] = byte(m.gloss);
        L[at * 4 + 2] = byte(m.glow > .5 ? 1 : m.glow || 0);
        if (solid && v.y > (room ? room.y0 : 0) + .1 && v.y < (room ? room.y0 : 0) + 1.7) {
          solid.x0 = Math.min(solid.x0, v.x); solid.x1 = Math.max(solid.x1, v.x);
          solid.z0 = Math.min(solid.z0, v.z); solid.z1 = Math.max(solid.z1, v.z);
          solid.y0 = Math.min(solid.y0, v.y); solid.y1 = Math.max(solid.y1, v.y);
        }
        let open = 1, warm = 0;
        if (room) {
          const y = v.y - room.y0, dim = (d, k = .32, w = .28) => 1 - k * Math.exp(-Math.max(0, d) / w);
          if (n.y < .7) open *= dim(y, .4, .2);
          if (n.y > -.7) open *= dim(room.h - y, .22, .3);
          if (Math.abs(n.x) < .7) open *= dim(room.hx - Math.abs(v.x - (room.x || 0)));
          if (Math.abs(n.z) < .7) open *= dim(room.hz - Math.abs(v.z - (room.z || 0)));
          if (flat && n.y > .7) for (const s of shades) {
            if (s[1] > room.y0 + .35) continue;
            const d = Math.hypot(Math.max(s[0] - v.x, 0, v.x - s[3]), Math.max(s[2] - v.z, 0, v.z - s[5]));
            if (d < .3) open *= .62 + .38 * d / .3;
          }
          for (const l of lamps) {
            to.subVectors(l.p, v);
            const d = Math.max(.12, to.length()), f = Math.max(0, n.dot(to) / d * .85 + .15) * l.i / (d * d * .9 + 1.1);
            if (f < .02) continue;
            warm += flat && l.main && blocked(v, l.p) ? f * .35 : f;
          }
          warm = (warm * .115 + .1 + .16 * Math.max(0, -n.y)) * (.35 + .65 * open);   // the last: light off the floor
          L[at * 4 + 3] = 255;
        } else if (o.eaves) {                       // under the roof, and down by the grass
          open = Math.min(1, .62 + Math.max(0, o.eaves - v.y) * .55, .72 + v.y * .6);
        }
        L[at * 4] = byte(warm);
        L[at * 4 + 1] = byte(open);
      }
      const count = g.index ? g.index.count : p.count, base = at - p.count, flip = turned !== (side === 1);
      for (let i = 0; i < count; i += 3) {
        const q = k => base + (g.index ? g.index.getX(i + k) : i + k);
        I[ii++] = q(0); I[ii++] = q(flip ? 2 : 1); I[ii++] = q(flip ? 1 : 2);
      }
    }
  }
  return { P, N, U, A, D, L, I, nv, ni, solids: solids.filter(s => s.x1 > s.x0) };
}
// What bake() finds there to bump into, without the work of putting it all together
function solidsOf(root, y0) {
  root.updateMatrixWorld(true);
  const solids = [], v = new THREE.Vector3();
  (function walk(o, solid) {
    if (o.solid) solids.push(solid = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, y0: 1e9, y1: -1e9 });
    if (o.isMesh && solid) {
      const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
        if (v.y <= y0 + .1 || v.y >= y0 + 1.7) continue;
        solid.x0 = Math.min(solid.x0, v.x); solid.x1 = Math.max(solid.x1, v.x);
        solid.z0 = Math.min(solid.z0, v.z); solid.z1 = Math.max(solid.z1, v.z);
        solid.y0 = Math.min(solid.y0, v.y); solid.y1 = Math.max(solid.y1, v.y);
      }
    }
    for (const c of o.children) walk(c, solid);
  })(root, null);
  return solids.filter(s => s.x1 > s.x0);
}
// A room to be baked when its turn comes (see later.js)
const lotOf = (root, room) => ({ solids: solidsOf(root, room.y0), bake: () => bake(root, room) });
// The tiny things of a shop once more, in very few triangles, to be seen from across the
// square before the real ones are drawn: its fruit, blossom, lanterns and garlands would
// pop up in front of you otherwise. Nothing here may draw from R(), or every shop would change.
function simpler(root) {
  root.updateMatrixWorld(true);
  const out = new THREE.Group(), box = new THREE.Box3(), size = new THREE.Vector3(), mid = new THREE.Vector3();
  const leavesOf = g => {                          // one leaf in four, that much bigger
    const p = g.attributes.position, P = [], N = [], T = [], I = [];
    for (let i = 0; i + 3 < p.count; i += 16) {
      const at = P.length / 3;
      for (let a = 0; a < 3; a++) mid.setComponent(a, (p.getComponent(i, a) + p.getComponent(i + 2, a)) / 2);
      for (let k = 0; k < 4; k++) for (let a = 0; a < 3; a++) {
        P.push(mid.getComponent(a) + (p.getComponent(i + k, a) - mid.getComponent(a)) * 1.9);
        N.push(g.attributes.normal.getComponent(i + k, a)); T.push(g.attributes.tint.getComponent(i + k, a));
      }
      I.push(at, at + 1, at + 2, at, at + 2, at + 3, at, at + 2, at + 1, at, at + 3, at + 2);
    }
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('tint', new THREE.Float32BufferAttribute(T, 3));
    return q.setIndex(I);
  };
  const block = g => { g.boundingBox.getSize(size); g.boundingBox.getCenter(mid); return new THREE.BoxGeometry(size.x, size.y, size.z).translate(mid.x, mid.y, mid.z); };
  const cut = (o, l) => {
    const g = o.geometry, p = g.parameters || {};
    if (o.material === leafM) return leavesOf(g);
    if (g.type === 'SphereGeometry') return l < .2 ? new THREE.OctahedronGeometry(p.radius * 1.1) : new THREE.SphereGeometry(p.radius, 7, 5);
    if (g.type === 'TorusGeometry') return l < .25 ? null : new THREE.TorusGeometry(p.radius, p.tube, 3, 10, p.arc);
    if (g.type === 'ConeGeometry' || g.type === 'CylinderGeometry') { const n = g.type === 'ConeGeometry'; return new THREE.CylinderGeometry(n ? 0 : p.radiusTop, n ? p.radius : p.radiusBottom, p.height, l < .2 ? 3 : 5, 1, l < .2); }
    return block(g);
  };
  (function walk(o, kind) {
    kind = o.kind || kind;
    if (o.isMesh && !kind) {
      const l = longest(o, box), g = (o.material === leafM || (l < GRAIN && l > .07)) && cut(o, l);
      if (g) {
        const m = new THREE.Mesh(g, o.material);
        m.matrixAutoUpdate = false; m.matrix.copy(o.matrixWorld); m.eaves = o.eaves;
        out.add(m);
      }
    }
    for (const c of o.children) walk(c, kind);
  })(root, null);
  return out;
}
function geometryOf(lots) {
  const nv = lots.reduce((s, l) => s + l.nv, 0), ni = lots.reduce((s, l) => s + l.ni, 0), geo = new THREE.BufferGeometry();
  const all = (key, T, size) => { const a = new T(nv * size); let at = 0; for (const l of lots) { a.set(l[key], at); at += l[key].length; } return a; };
  geo.setAttribute('position', new THREE.BufferAttribute(all('P', Float32Array, 3), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(all('N', Int8Array, 4), 4, true));
  geo.setAttribute('uv', new THREE.BufferAttribute(all('U', Float32Array, 2), 2));
  geo.setAttribute('cA', new THREE.BufferAttribute(all('A', Uint8Array, 4), 4, true));
  geo.setAttribute('cB', new THREE.BufferAttribute(all('D', Uint8Array, 4), 4, true));
  geo.setAttribute('lit', new THREE.BufferAttribute(all('L', Uint8Array, 4), 4, true));
  const I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let at = 0, base = 0;
  for (const l of lots) { for (let i = 0; i < l.ni; i++) I[at++] = l.I[i] + base; base += l.nv; }
  geo.setIndex(new THREE.BufferAttribute(I, 1));
  geo.computeBoundingSphere();
  return geo;
}
function meshOf(lots, shadow = true) {
  const m = new THREE.Mesh(geometryOf(lots), material);
  m.castShadow = shadow;
  m.receiveShadow = true;
  m.userData.nature = true;                       // the rest of the game leaves it alone: see perf.js and grass.js
  return m;
}

// The same, but its shapes are only put together when its turn comes. make: gives the lots,
// one at a time if it is a generator; then: called once they are there
const EMPTY = new THREE.BufferGeometry();
EMPTY.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
EMPTY.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0);
EMPTY.boundingBox = new THREE.Box3(new THREE.Vector3(), new THREE.Vector3());
function meshLater(at, make, shadow, then) {
  const m = new THREE.Mesh(EMPTY, material);
  m.castShadow = !!shadow;
  m.receiveShadow = true;
  m.userData.nature = true;
  LATER.add(at, function* () {
    const lots = [];
    for (const f of make) { lots.push(f()); yield; }
    const g = geometryOf(lots);
    LATER.show(m, () => { m.geometry = g; if (then) then(m, lots); });
  });
  return m;
}

// ==================== putting homes in the world ====================
const CELL = 60, cells = new Map(), blocks = [], shown = [], trims = [], leaves = [], panes = [];
// How far off things are drawn, at each graphics level (see GFX_LEVELS in perf.js):
// the full outside, its small trimmings (for a shop then the simple ones, see simpler()), and a room seen through the window
const REACH = [{ full: 70, tiny: 34, lite: 60, room: 10 }, { full: 55, tiny: 26, lite: 55, room: 9 }, { full: 42, tiny: 18, lite: 48, room: 7 }, { full: 34, tiny: 14, lite: 45, room: 5 }];
const within = (d, r, was) => d < (was ? r * 1.1 : r);   // a little slack, or it would flicker on the line
// Outsides are shared out into squares of the map, one mesh each. Its triangles are in four runs,
// far, basic, mid and near: from far off all but the last are drawn, close by all but the first,
// and shadows are always cast by the first two.
function outside(root, shop) {
  sharp = false;
  root.updateMatrixWorld(true);
  const k = Math.floor(root.position.x / CELL) + ',' + Math.floor(root.position.z / CELL), c = cells.get(k) || cells.set(k, { roots: [], at: [] }).get(k), here = [root.position.x, root.position.z];
  c.roots.push(root);
  c.at.push(here);
  const m = meshLater(here, [() => bake(root, null, 'tiny')], false);
  m.visible = false;
  scene.add(m);
  const lite = shop ? meshLater(here, [() => bake(simpler(root))], false) : null;
  if (lite) { lite.visible = false; scene.add(lite); }
  trims.push({ m, lite, x: root.position.x, z: root.position.z });
}
// A door: its boards, and the ironwork only close by
function leaf(root) {
  sharp = false;
  const at = [0, 0];                              // its place in the world, once it is hung (see LATER.add)
  const m = meshLater(at, ['basic', 'mid', 'near', 'tiny'].map(part => () => bake(root, null, part)), true,
                      (m, [boards, mid]) => leaves.push({ m, boards: boards.ni + mid.ni, all: m.geometry.index.count }));
  m.place = at;
  return m;
}
// A room: lots baked about its own middle. Only drawn when somebody could see in;
// one that is `up` a stair, only from inside the house.
function inside(lots, x, z, rotY, hx, hz, up) {
  const m = meshLater([x, z], lots.map(l => l.bake), false), turned = Math.round(Math.sin(rotY)) !== 0;
  m.position.set(x, 0, z);
  m.rotation.y = rotY;
  m.visible = false;
  m.updateMatrix();
  scene.add(m);
  shown.push({ m, x, z, hx: turned ? hz : hx, hz: turned ? hx : hz, up });
  return m;
}
function finish() {
  for (const c of cells.values()) {
    const m = meshLater(c.at, ['far', 'basic', 'mid', 'near'].flatMap(part => c.roots.map(root => () => bake(root, null, part))), true, (m, lots) => {
      const k = c.roots.length, n = i => lots.slice(i * k, i * k + k).reduce((s, l) => s + l.ni, 0), far = n(0), basic = n(1), mid = n(2), geo = m.geometry;
      const b = { m, at: c.at, shade: [0, far + basic], simple: [0, far + basic + mid], full: [far, basic + mid + n(3)], close: false };
      m.onBeforeShadow = () => geo.setDrawRange(...b.shade);
      m.onAfterShadow = () => geo.setDrawRange(...(b.close ? b.full : b.simple));
      geo.setDrawRange(...b.simple);
      blocks.push(b);
    });
    scene.add(m);
  }
  cells.clear();
  if (panes.length) { scene.add(glazing(panes.splice(0))); }
}

// ---------- windows ----------
// From far off a window shows curtains and a dark room; come close and the glass
// clears, and the real room is there behind it. After dark most of them light up.
const glassU = { night: { value: 0 }, clear: { value: 13 }, sky: { value: new THREE.Color() }, sun: { value: 1 },
                 fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 2 } };
const glassM = new THREE.ShaderMaterial({
  uniforms: glassU, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
  vertexShader: `attribute vec4 tone; varying vec2 vP; varying vec4 vTone; varying vec3 vEye; varying vec3 vN;
    void main() { vP = uv; vTone = tone; vec4 e = modelViewMatrix * vec4(position, 1.0); vEye = e.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * e; }`,
  fragmentShader: `uniform float night, sun, clear, fogNear, fogFar; uniform vec3 sky, fogColor; varying vec2 vP; varying vec4 vTone; varying vec3 vEye; varying vec3 vN;
    void main() {
      float away = length(vEye), code = floor(vTone.a * 6.0), lit = mod(code, 2.0), veil = step(1.5, code), blind = step(3.5, code), x = abs(vP.x * 2.0 - 1.0);
      vec3 to = reflect(normalize(vEye), normalize(gl_FrontFacing ? vN : -vN));
      float edge = blind > 0.5 ? 1.0 : smoothstep(0.52, 0.56, x + 0.08 * vP.y), fold = 0.86 + 0.14 * sin(x * 34.0);
      vec3 cloth = pow(vTone.rgb, vec3(2.2)) * fold, room = vec3(0.035, 0.028, 0.022) * (1.4 - vP.y);
      float day = sun * 0.5;
      vec3 c = mix(room, cloth * day, edge);
      c += lit * night * mix(vec3(1.0, 0.62, 0.26) * (0.75 + 0.35 * vP.y), cloth * vec3(1.0, 0.6, 0.28) * 1.3, edge);
      float shine = pow(1.0 - abs(dot(normalize(vEye), normalize(vN))), 3.0) * 0.6 + 0.10 + 0.10 * smoothstep(0.02, 0.0, abs(fract(vP.x * 0.6 + vP.y * 0.8) - 0.5) - 0.12);
      float far = max(veil, smoothstep(clear * 0.6, clear * 0.95, away)), a = mix(shine * (1.0 - 0.6 * night), 1.0, far);
      vec3 refl = sky * mix(0.8, 1.15, smoothstep(-0.2, 0.6, to.y));
      c = far > 0.0 ? mix(refl, mix(c, refl, shine * (1.0 - 0.5 * night)), far) : refl;
      if (!gl_FrontFacing) { c = sky; a = 0.07; }
      c = mix(c, fogColor, smoothstep(fogNear, fogFar, away));
      gl_FragColor = vec4(c, a);
      #include <colorspace_fragment>
    }` });
glassM.userData.nature = true;
let paneCount = 0;
// at: where the pane is (a group facing outwards); cloth: its curtains; blind: they are drawn;
// up: upstairs, so from outside there is never a real room behind it
function pane(at, w, h, cloth, blind, up) {
  at.updateWorldMatrix(true, false);
  const v = new THREE.Vector3(), out = { P: [], N: [], T: [] }, lit = ++paneCount % 4 !== 0;
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) out.P.push(...v.set(a * w / 2, b * h / 2, 0).applyMatrix4(at.matrixWorld).toArray());
  v.set(0, 0, 1).transformDirection(at.matrixWorld);
  out.N = v.toArray();
  out.T = [(cloth >> 16) / 255, (cloth >> 8 & 255) / 255, (cloth & 255) / 255, ((blind ? 4 : up ? 2 : 0) + (lit ? 1 : 0) + .5) / 6];
  panes.push(out);
}
function glazing(list) {
  const P = [], N = [], U = [], T = [], I = [];
  list.forEach((p, i) => {
    P.push(...p.P);
    for (const uv of [[0, 0], [1, 0], [1, 1], [0, 1]]) { N.push(...p.N); U.push(...uv); T.push(...p.T); }
    I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  geo.setAttribute('tone', new THREE.Float32BufferAttribute(T, 4));
  geo.setIndex(I);
  const m = new THREE.Mesh(geo, glassM);
  m.userData.nature = true;
  m.frustumCulled = false;                        // so that look() below is asked every frame
  m.renderOrder = 1;
  m.onBeforeRender = look;
  return m;
}
// Is any corner of a house in front of you?
const ahead = s => [-1, 1].some(a => [-1, 1].some(b => -(s.x + a * s.hx - pos.x) * Math.sin(yaw) - (s.z + b * s.hz - pos.z) * Math.cos(yaw) > -.3));
// Once a frame: which rooms are near enough to see into, and how light it is
let lookedAt = -1;
function look(r) {
  if (r.info.render.frame === lookedAt) return;
  lookedAt = r.info.render.frame;
  const reach = REACH[typeof GFX === 'undefined' ? 0 : GFX.level] || REACH[0], feet = pos.y - PLAYER.height;
  for (const s of shown) {
    const off = Math.hypot(Math.max(0, Math.abs(pos.x - s.x) - s.hx), Math.max(0, Math.abs(pos.z - s.z) - s.hz));
    s.m.visible = s.up ? off < .05 && Math.abs(feet - s.up) < 4.2 : off < reach.room && (off < .05 ? feet < 5.5 : ahead(s));
  }
  for (const t of trims) {
    const d = Math.hypot(t.x - pos.x, t.z - pos.z);
    t.m.visible = within(d, reach.tiny, t.m.visible);
    if (t.lite) t.lite.visible = !t.m.visible && within(d, reach.lite, t.lite.visible);
  }
  for (const l of leaves) {
    const e = l.m.matrixWorld.elements;
    l.m.geometry.setDrawRange(0, Math.hypot(e[12] - pos.x, e[14] - pos.z) < reach.tiny ? l.all : l.boards);
  }
  for (const b of blocks) {
    b.close = b.at.some(([x, z]) => within(Math.hypot(x - pos.x, z - pos.z), reach.full, b.close));
    b.m.geometry.setDrawRange(...(b.close ? b.full : b.simple));
  }
  glassU.clear.value = reach.room;
  SHADE_IN.homeBumps.value = reach === REACH[3] ? 0 : 1;
  const night = typeof DAY === 'undefined' ? 0 : DAY.night;
  SHADE_IN.homeNight.value = glassU.night.value = night;
  glassU.sky.value.copy(scene.background).multiplyScalar(.75);
  glassU.sun.value = 1 - night * .85;
  glassU.fogColor.value.copy(scene.fog.color);
  glassU.fogNear.value = scene.fog.near;
  glassU.fogFar.value = scene.fog.far;
}

return { seed, R, pick, M, C, glow, wood, cloth, metal, uvw, softBox, add, B, Bn, Cy, Sp, La, To, Tube, grp, lamp, sheet, paint, scatter, bush, flowers,
         bake, meshOf, EMPTY, meshLater, lotOf, outside, inside, finish, pane, material, shown, trims, blocks, leaf, outdoors: () => { sharp = true; }, P: {}, S: {} };
})();
