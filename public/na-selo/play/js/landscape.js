// landscape.js — The shape of the land: the boulder hill, the river bed, the lake, and what grows there
// Part of Na Selo. Files share one global scope and load in order (see index.html).
//
// The hill, the river and the lake are one height map, LAND. What you see and
// what you walk on are both read from it, so feet always meet the ground.
//   natureGround(x, z)   height of the hill or bed here (0 on ordinary ground)
//   natureClear(x, z)    false on the hill, in the bed and on the banks
//   natureTick(dt)       called every frame from main.js
'use strict';

const LAND = { x0: -95, z0: -125, st: 0.5, nx: 681, nz: 601 };   // to x 245, z 175
LAND.h = new Float32Array(LAND.nx * LAND.nz);
LAND.sd = new Float32Array(LAND.nx * LAND.nz).fill(99);          // metres to the water's edge, negative in it
LAND.on = new Uint8Array(LAND.nx * LAND.nz);                     // 1 where the land is drawn by this file
const WATER_Y = -0.24;                                           // the river and the lake stand at one level

function landAt(list, x, z) {
  const fx = (x - LAND.x0) / LAND.st, fz = (z - LAND.z0) / LAND.st, i = Math.floor(fx), j = Math.floor(fz);
  if (i < 0 || j < 0 || i >= LAND.nx - 1 || j >= LAND.nz - 1) return list === LAND.sd ? 99 : 0;
  const u = fx - i, v = fz - j, k = j * LAND.nx + i;
  return (list[k] * (1 - u) + list[k + 1] * u) * (1 - v) + (list[k + LAND.nx] * (1 - u) + list[k + LAND.nx + 1] * u) * v;
}
function natureGround(x, z) { return landAt(LAND.h, x, z); }
function natureClear(x, z) {
  const i = Math.round((x - LAND.x0) / LAND.st), j = Math.round((z - LAND.z0) / LAND.st);
  return i < 0 || j < 0 || i >= LAND.nx || j >= LAND.nz || !LAND.on[j * LAND.nx + i];
}

{
  const { vnoise, fbm, ss, mix, clamp } = NATURE;
  const HALF = RIVER.width / 2 - 0.3, bridge = RIVER.crossings[0];
  let seed = 90210;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, R = (a, b) => a + rnd() * (b - a);

  // ==================== the height map ====================
  const P = RIVER.path;
  const cum = [SPRING_DIST];
  for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  // how far from the middle of the river, which way it runs here, and how far along
  function course(x, z) {
    let best = 1e9, along = 0, tx = 0, tz = 0, nx = 0, nz = 0;
    for (let i = 0; i < P.length - 1; i++) {
      const ex = P[i + 1][0] - P[i][0], ez = P[i + 1][1] - P[i][1], l = Math.hypot(ex, ez);
      const t = clamp(((x - P[i][0]) * ex + (z - P[i][1]) * ez) / (l * l));
      const d = Math.hypot(x - P[i][0] - ex * t, z - P[i][1] - ez * t), w = 1 / (d * d + 1) ** 2;
      tx += ex / l * w; tz += ez / l * w;            // blended, so the current swings round the bends
      if (d < best) { best = d; along = cum[i] + l * t; nx = P[i][0] + ex * t; nz = P[i][1] + ez * t; }
    }
    const l = Math.hypot(tx, tz) || 1;
    return { d: best, along, tx: tx / l, tz: tz / l, x: nx, z: nz };
  }
  function lakeSD(x, z) {
    const qx = Math.abs(x - LAKE.x) - LAKE.hw + 2, qz = Math.abs(z - LAKE.z) - LAKE.hd + 2;
    return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - 2;
  }
  // The hill as the eye should see it: ledges of grass and faces of rock, but
  // nowhere too steep to walk straight up, and never wider than its old terraces
  function hillShape(x, z) {
    const dx = Math.abs(x - HILL.x), dz = Math.abs(z - HILL.z), q = (dx ** 3.4 + dz ** 3.4) ** (1 / 3.4);
    if (q > HILL.baseHalf + 0.5) return 0;
    const d = q + (fbm(x * 0.16 + 9, z * 0.16 + 40, undefined, 4, 11) - 0.36) * 4.4 * ss(3.2, 7, q);
    const hh = clamp((HILL.baseHalf - d) / (HILL.baseHalf - HILL.topHalf)) * HILL.height, B = HILL.height / 5;
    const k = Math.min(hh / B, 4.999), t = (Math.floor(k) + ss(0.25, 0.95, k % 1)) * B;
    let h = mix(hh, t, 0.62) + (fbm(x * 0.7, z * 0.7 + 60, undefined, 3, 12) - 0.5) * 0.7 * ss(0, 1.5, hh) * ss(3.2, 5, q);
    // a gully down the north face for the cascade
    if (z > HILL.z + 3.2) h -= 0.6 * ss(2.3, 0.9, dx + (vnoise(z * 0.8, 1) - 0.5) * 0.5) * ss(5.6, 7.4, z - HILL.z) * ss(0.3, 1.5, h);
    return Math.max(0, h) * ss(HILL.baseHalf + 0.5, HILL.baseHalf - 0.3, q);
  }
  const onRoad = (x, z, r) => roadRects.some(o => x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r);
  const flow = new Map();     // the river's direction and distance, for the cells that need them
  const near = (x, z) => x > HILL.x - 18 && x < HILL.x + 18 && z > HILL.z - 18 && z < HILL.z + 18;
  // most of the map is nowhere near any of this: look at it in 8 m squares first
  const busy = new Set();
  for (let j = 0; j < LAND.nz; j += 16) for (let i = 0; i < LAND.nx; i += 16) {
    const x = LAND.x0 + (i + 8) * LAND.st, z = LAND.z0 + (j + 8) * LAND.st;
    if (course(x, z).d < HALF + 11 || lakeSD(x, z) < 11 || Math.max(Math.abs(x - HILL.x), Math.abs(z - HILL.z)) < 24) busy.add((j >> 4) * 1000 + (i >> 4));
  }
  for (let j = 0; j < LAND.nz; j++) for (let i = 0; i < LAND.nx; i++) {
    if (!busy.has((j >> 4) * 1000 + (i >> 4))) { i |= 15; continue; }
    const x = LAND.x0 + i * LAND.st, z = LAND.z0 + j * LAND.st, k = j * LAND.nx + i;
    const c = course(x, z), l = lakeSD(x, z), hill = near(x, z);
    if (c.d > HALF + 4 && l > 4 && !hill) continue;
    const wob = (vnoise(x * 0.45, z * 0.45, undefined, 5) - 0.5) * 0.7 + (vnoise(x * 1.4, z * 1.4, undefined, 6) - 0.5) * 0.3;
    let sd = Math.min(c.d - HALF + wob, l - 0.5 + wob * 0.8);
    if (Math.abs(x - bridge.x) < 8 && Math.abs(z - bridge.z) < 4.2) sd = 99;   // solid ground under the road bridge
    if (!hill && sd < 3 && onRoad(x, z, 0)) sd = 99;                            // and under any other road
    const h = hill ? hillShape(x, z) : 0;
    const bank = sd > 0 ? mix(WATER_Y - 0.02, 0.045, ss(-0.15, 1.5, sd)) : WATER_Y - 0.02 - Math.min(0.34, -sd * 0.22);
    LAND.sd[k] = sd;
    LAND.h[k] = sd > 2.3 && h < 0.01 ? 0 : (sd > 1.5 ? 0.045 : bank) * ss(1.5, 0, h) + h * ss(-0.4, 1.7, sd);
    LAND.on[k] = sd < 2.3 || h > 0 ? 1 : 0;
    if (sd < 1.6) {
      const run = ss(-3, 3, l) * ss(3, -1, c.d - HALF);
      // the last reach is backed up from the lake, so it is wet even when the spring is dry
      flow.set(k, [c.tx * run, c.tz * run, l < 7 ? mix(-12, 0, clamp(l / 7)) : c.along]);
    }
  }

  // ==================== drawing it ====================
  const CHUNK = 60;
  // Every cell the test picks, gathered into blocks so the far ones are skipped
  function sheet(pick, y, material, more) {
    const blocks = new Map(), out = [];
    for (let j = 0; j < LAND.nz - 1; j++) for (let i = 0; i < LAND.nx - 1; i++) {
      const k = j * LAND.nx + i;
      if (!pick(k)) continue;
      const key = Math.floor((LAND.x0 + i * LAND.st) / CHUNK) + ',' + Math.floor((LAND.z0 + j * LAND.st) / CHUNK);
      (blocks.get(key) || blocks.set(key, []).get(key)).push(k);
    }
    for (const cells of blocks.values()) {
      const ids = new Map(), pos = [], nor = [], sd = [], ext = [], idx = [];
      const id = k => {
        if (ids.has(k)) return ids.get(k);
        const i = k % LAND.nx, j = (k - i) / LAND.nx, h = LAND.h, n = pos.length / 3;
        pos.push(LAND.x0 + i * LAND.st, y ?? h[k], LAND.z0 + j * LAND.st);
        const gx = i && i < LAND.nx - 1 ? (h[k + 1] - h[k - 1]) / (2 * LAND.st) : 0;
        const gz = j && j < LAND.nz - 1 ? (h[k + LAND.nx] - h[k - LAND.nx]) / (2 * LAND.st) : 0;
        const l = Math.hypot(gx, 1, gz);
        if (y === undefined) nor.push(-gx / l, 1 / l, -gz / l); else nor.push(0, 1, 0);
        sd.push(Math.min(9, LAND.sd[k]));
        if (more) ext.push(...(flow.get(k) || [0, 0, 1e5]));
        ids.set(k, n);
        return n;
      };
      for (const k of cells) { const a = id(k), b = id(k + 1), c = id(k + LAND.nx), d = id(k + LAND.nx + 1); idx.push(a, c, b, b, c, d); }
      const g = new THREE.BufferGeometry();
      g.setIndex(idx);
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('aSd', new THREE.Float32BufferAttribute(sd, 1));
      if (more) g.setAttribute('aFlow', new THREE.Float32BufferAttribute(ext, 3));
      const m = new THREE.Mesh(g, material);
      m.userData.nature = true;
      scene.add(m);
      out.push(m);
    }
    return out;
  }
  const drawn = k => LAND.on[k] || LAND.on[k + 1] || LAND.on[k + LAND.nx] || LAND.on[k + LAND.nx + 1];
  const onHill = k => near(LAND.x0 + (k % LAND.nx) * LAND.st, LAND.z0 + Math.floor(k / LAND.nx) * LAND.st);
  for (const m of sheet(k => drawn(k) && onHill(k), undefined, NATURE.hillMat)) m.castShadow = m.receiveShadow = true;
  for (const m of sheet(k => drawn(k) && !onHill(k), undefined, NATURE.bankMat)) m.receiveShadow = true;
  // The lawn has a hole wherever the banks dip below it
  {
    const d = new Uint8Array(LAND.nx * LAND.nz);
    for (let k = 0; k < d.length; k++) d[k] = clamp(LAND.sd[k] / 8 + 0.5) * 255;
    const t = new THREE.DataTexture(d, LAND.nx, LAND.nz, THREE.RedFormat);
    t.unpackAlignment = 1;
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    const lawn = lawnMat.onBeforeCompile;
    lawnMat.onBeforeCompile = (s, r) => {
      lawn(s, r);
      s.uniforms.tShore = { value: t };
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tShore;')
        .replace('#include <map_fragment>', `{ vec2 g = (vec2(vMapUv.x, -vMapUv.y) * 9.0 - vec2(${LAND.x0}.0, ${LAND.z0}.0)) / ${LAND.st} + 0.5;
          vec2 e = g / vec2(${LAND.nx}.0, ${LAND.nz}.0);
          if (e.x > 0.0 && e.y > 0.0 && e.x < 1.0 && e.y < 1.0 && (texture2D(tShore, e).r - 0.5) * 8.0 < 1.35) discard; }
        #include <map_fragment>`);
    };
    lawnMat.customProgramCacheKey = () => 'lawn with a shore';
    lawnMat.needsUpdate = true;
  }

  // ==================== water ====================
  const cube = new THREE.WebGLCubeRenderTarget(512, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  // Painted in the same colours as the screen, so that every shader is shared with
  // it. Otherwise each one is built a second time, which stops the game for seconds.
  cube.isXRRenderTarget = true;
  cube.texture.colorSpace = THREE.SRGBColorSpace;
  const eye = new THREE.CubeCamera(0.5, 400, cube);
  eye.position.set(LAKE.x, WATER_Y + 0.6, LAKE.z);
  eye.coordinateSystem = renderer.coordinateSystem;
  eye.updateCoordinateSystem();
  eye.updateMatrixWorld(true);
  const shared = { tRip: { value: NATURE.ripTex }, uT: NATURE.time, uFill: { value: 0 }, uLight: { value: new THREE.Color(1, 1, 1) },
                   uSky: { value: new THREE.Color() }, uSun: { value: new THREE.Color() }, uDir: { value: new THREE.Vector3(0, 1, 0) },
                   tCube: { value: cube.texture }, uCube: { value: 0 }, uEye: { value: eye.position } };
  const wet = (vert, frag, side = THREE.FrontSide) => {
    const uniforms = THREE.UniformsUtils.clone(THREE.UniformsLib.fog);
    Object.assign(uniforms, shared);
    return new THREE.ShaderMaterial({ transparent: true, fog: true, side, uniforms,
      vertexShader: `#include <common>
#include <fog_pars_vertex>
${vert}
#include <fog_vertex>
}`, fragmentShader: `#include <common>
#include <fog_pars_fragment>
uniform sampler2D tRip; uniform samplerCube tCube; uniform float uT, uFill, uCube; uniform vec3 uLight, uSky, uSun, uDir, uEye;
${frag}
#include <colorspace_fragment>
#include <fog_fragment>
}` });
  };
  const waterMat = wet(`attribute float aSd; attribute vec3 aFlow; varying float vSd, vDist; varying vec2 vF; varying vec3 vW;
void main() { vSd = aSd; vF = aFlow.xy; vDist = aFlow.z; vW = position;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;`,
  `varying float vSd, vDist; varying vec2 vF; varying vec3 vW;
vec3 flow(vec2 p, float k) {
  float a = fract(uT * .45), b = fract(uT * .45 + .5);
  return mix(texture2D(tRip, p * k - vF * a * k * 3.).rgb, texture2D(tRip, p * k + .43 - vF * b * k * 3.).rgb, abs(a * 2. - 1.));
}
void main() {
  // the leading edge of the water, while the bed is filling
  float lead = smoothstep(uFill + 1., uFill - 5., vDist);
  if (lead <= .01) discard;
  vec2 p = vW.xz; float run = length(vF), dist = length(cameraPosition - vW);
  vec3 a = texture2D(tRip, (p + uT * vec2(.22, .13)) * .075).rgb, b = flow(p.yx - uT * vec2(.16, .2), .19), c = flow(p, .5);
  float near = smoothstep(110., 12., dist);
  vec2 s = (a.xy - .5) * .30 + (b.yx - .5) * .26 + (c.xy - .5) * (.16 + run * .5) * near;
  s *= mix(.5, 1.25, run) * mix(.35, 1., near);
  vec3 n = normalize(vec3(-s.x, 1., -s.y)), v = normalize(cameraPosition - vW), r = reflect(-v, n);
  r.y = abs(r.y);
  float fr = .03 + .97 * pow(1. - max(dot(n, v), 0.), 5.);
  vec3 refl = uSky * mix(.72, 1., smoothstep(.0, .35, r.y));
  if (uCube > .5 && run < .9) {
    vec3 o = vW - uEye; float bb = dot(o, r), t = -bb + sqrt(max(bb * bb - dot(o, o) + 1764., 0.));
    vec3 q = o + r * t; q.x = -q.x;
    vec3 seen = textureCube(tCube, q).rgb;
    seen = mix(pow(seen * .9478672986 + .0521327014, vec3(2.4)), seen * .0773993808, vec3(lessThanEqual(seen, vec3(.04045))));
    refl = mix(seen, refl, smoothstep(.2, .9, run));
  }
  float d = max(-vSd, 0.);
  vec3 col = mix(vec3(.10, .24, .20), vec3(.018, .095, .125), smoothstep(.3, 6., d));
  col = mix(col, vec3(.05, .19, .20), run * .5) + vec3(.02, .07, .06) * (a.b + b.b - 1.);
  col *= uLight;
  float al = mix(.34, .96, smoothstep(.1, mix(4.5, 3.0, run), d));
  col = mix(col, refl, fr * .9); al = max(al, fr);
  float g = max(dot(r, uDir), 0.);
  col += uSun * (pow(g, 260.) * 1.5 + pow(g, 30.) * .06);
  float lap = vSd + .12 * sin(uT * .9 + p.x * .6 + p.y * .4) + (b.b - .5) * .9;
  float foam = smoothstep(-.26, -.06, lap) * smoothstep(.52, .80, c.b + b.b * .25) * .6;
  vec2 td = run > .01 ? vF / run : vec2(1, 0), fu = vec2(dot(p, td), dot(p, vec2(-td.y, td.x)));
  float st = texture2D(tRip, vec2(fu.x * .07 - uT * .16, fu.y * .32)).b * .6 + texture2D(tRip, vec2(fu.x * .19 - uT * .3, fu.y * .7)).b * .4;
  foam += run * smoothstep(.62, .82, st) * .42;
  foam += smoothstep(3.6, .4, length(p - vec2(${HILL.x}., ${(HILL.z + 14.4).toFixed(1)})) + (c.b - .5) * 5.) * .95;
  foam += smoothstep(uFill - 9., uFill - 3., vDist) * step(0., vDist) * .7;
  foam = clamp(foam, 0., 1.);
  col = mix(col, vec3(.80, .88, .90) * uLight, foam); al = max(al, foam);
  gl_FragColor = vec4(col, al * lead);`);
  const sheets = sheet(k => (LAND.sd[k] < 0.7 || LAND.sd[k + 1] < 0.7 || LAND.sd[k + LAND.nx] < 0.7 || LAND.sd[k + LAND.nx + 1] < 0.7) &&
                            LAND.sd[k] < 20 && LAND.sd[k + 1] < 20 && LAND.sd[k + LAND.nx] < 20 && LAND.sd[k + LAND.nx + 1] < 20, WATER_Y, waterMat, true);

  // the cascade, ledge by ledge down the gully to the spring
  const foot = RIVER.spring[1] - 3.2, head = HILL.z + 3.0;
  const fallAt = t => {
    const z = mix(head, foot, t), h = x => landAt(LAND.h, x, z);
    return [z, Math.max(WATER_Y + 0.02, (h(HILL.x) + h(HILL.x - 0.6) + h(HILL.x + 0.6)) / 3 + 0.2)];
  };
  {
    const pos = [], uv = [], dist = [], idx = [], X = 9, N = 110;
    let len = 0, was = null;
    for (let j = 0; j <= N; j++) {
      const [z, y] = fallAt(j / N);
      if (was) len += Math.hypot(z - was[0], y - was[1]);
      was = [z, y];
      for (let i = 0; i <= X; i++) {
        const u = i / X * 2 - 1;
        pos.push(HILL.x + u * mix(1.0, 1.7, j / N), y + (1 - u * u) * 0.12 - 0.05, z);
        uv.push(u, len);
        dist.push(j / N * CASCADE_DIST);
      }
      if (j) for (let i = 0; i < X; i++) { const a = (j - 1) * (X + 1) + i, c = a + X + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setIndex(idx);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('aDist', new THREE.Float32BufferAttribute(dist, 1));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, wet(`attribute float aDist; varying float vDist; varying vec2 vU; varying vec3 vN;
void main() { vU = uv; vN = normal; vDist = aDist;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;`,
    `varying float vDist; varying vec2 vU; varying vec3 vN;
void main() {
  if (vDist >= uFill) discard;
  float st = 1. - abs(vN.y), a = texture2D(tRip, vec2(vU.x * .55, vU.y * .09 - uT * .42)).b, b = texture2D(tRip, vec2(vU.x * 1.4 + .3, vU.y * .2 - uT * .75)).b;
  float w = smoothstep(.40, .68, a * .55 + b * .45 + st * .16), e = 1. - smoothstep(.55, 1., abs(vU.x) + (b - .5) * .8);
  gl_FragColor = vec4(mix(vec3(.10, .27, .31), vec3(.86, .93, .95), w) * uLight, e * mix(.72, .97, w));`, THREE.DoubleSide));
    m.userData.nature = true;
    scene.add(m);
    sheets.push(m);
  }
  const mist = [];
  {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,.8)'); g.addColorStop(0.5, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    const map = new THREE.CanvasTexture(cv);
    for (let i = 0; i < 9; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0 }));
      s.visible = false;
      s.userData.o = i / 9; s.userData.x = R(-1.7, 1.7);
      scene.add(s);
      mist.push(s);
    }
  }
  // where the river goes in under the road bridge and comes out again
  {
    const cv = document.createElement('canvas');
    cv.width = 1024; cv.height = 80;
    const c = cv.getContext('2d');
    c.fillStyle = '#8b8880'; c.fillRect(0, 0, 1024, 80);
    for (let y = 0; y < 4; y++) for (let x = -1; x < 26; x++) {
      const v = 118 + Math.floor(rnd() * 34);
      c.fillStyle = `rgb(${v},${v - 3},${v - 10})`;
      c.fillRect(x * 42 + (y % 2) * 21 + 1.5, y * 20 + 1.5, 39, 17);
    }
    for (const x of [282, 512, 742]) {
      c.fillStyle = '#a5a196'; c.beginPath(); c.ellipse(x, 84, 106, 70, 0, 0, 7); c.fill();
      c.fillStyle = '#0c1012'; c.beginPath(); c.ellipse(x, 84, 92, 56, 0, 0, 7); c.fill();
    }
    const map = new THREE.CanvasTexture(cv);
    map.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.MeshLambertMaterial({ map });
    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(11, 0.86), face);
      m.position.set(bridge.x, -0.25, bridge.z + s * 4.52);
      m.rotation.y = s > 0 ? 0 : Math.PI;
      m.userData.nature = true;
      scene.add(m);
    }
  }

  // the spine road ends hard against the lake, so it gets a stone embankment
  for (const [x, z, w, d] of [[154.42, -81.5, 0.4, 27.4], [150, -95.1, 9.2, 0.4]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.95, d), NATURE.stoneMat);
    m.position.set(x, -0.33, z);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
  }

  // ==================== stones ====================
  const O = new THREE.Object3D(), groups = new Map();
  const dressing = [];      // reeds, pebbles and tufts: only drawn close by, and not at all on the lowest level
  const inst = (geo, material, list, shade = true) => {
    const o = new THREE.InstancedMesh(geo, material, list.length);
    list.forEach((m, i) => o.setMatrixAt(i, m));
    o.castShadow = shade; o.receiveShadow = true;
    o.userData.nature = true;
    o.computeBoundingSphere();
    scene.add(o);
    return o;
  };
  function stone(x, z, r, y = natureGround(x, z)) {
    O.position.set(x, y + r * 0.28, z);
    O.rotation.set(R(-0.4, 0.4), R(0, 6.28), R(-0.4, 0.4));
    O.scale.set(r * R(0.95, 1.2), r * R(0.85, 1.05), r * R(0.9, 1.15));
    O.updateMatrix();
    const big = r > 0.33, key = [big ? 's' : 'p', Math.floor(rnd() * (big ? 5 : 2)), Math.floor(x / 90), Math.floor(z / 90)].join();
    (groups.get(key) || groups.set(key, []).get(key)).push(O.matrix.clone());
  }
  // The hill's standing stones, laid out exactly as they always were, so every
  // player climbs the same slope. Low ones can be hurdled, tall ones cannot.
  // Any that stood in the cascade are gone.
  for (let t = 2; t < HILL.tiers - 1; t += 2) {
    const band = HILL.baseHalf - t * HILL.inset - HILL.inset / 2, n = 3 + (t % 3);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + t * 0.9, cs = Math.cos(a), sn = Math.sin(a), m = Math.max(Math.abs(cs), Math.abs(sn));
      let x = HILL.x + cs / m * band;
      const z = HILL.z + sn / m * band, r = 0.42 + ((t * 7 + i * 3) % 5) * 0.17;
      if (z > HILL.z && Math.abs(x - HILL.x) < 1.8 + r) continue;
      // and on the village side none stands straight up from where climbers start:
      // three there caught you between them, in the path of the boulders
      if (z < HILL.z - 5 && Math.abs(x - HILL.x) < 2.8 + r) x = HILL.x + (x < HILL.x ? -1 : 1) * (2.8 + r);
      const y = natureGround(x, z);
      stone(x, z, r, y);
      addObstacle(x, z, r * 0.85, r * 0.85, y - 0.6, y + r * 1.4);
    }
  }
  for (const [bx, bz, r] of [[-0.8, -1.06, 0.7], [1.05, -0.9, 0.5], [-1.1, 0.95, 0.6], [0.9, 1.1, 0.45]]) {
    const x = HILL.x + bx * (HILL.baseHalf + 2), z = HILL.z + bz * (HILL.baseHalf + 2);
    if (Math.abs(x - bridge.x) < 9 && Math.abs(z - bridge.z) < 6 || onRoad(x, z, r + 0.3)) continue;
    stone(x, z, r);
    addObstacle(x, z, r * 0.9, r * 0.9, 0, r * 1.4);
  }
  for (let i = 0; i < 130; i++) {              // loose bits round the foot
    const a = R(0, 6.28), q = R(12.5, 17.5), x = HILL.x + Math.cos(a) * q, z = HILL.z + Math.sin(a) * q;
    if (landAt(LAND.sd, x, z) > 0.3 && !onRoad(x, z, 1)) stone(x, z, R(0.08, 0.28));
  }
  for (let i = 0; i < 9; i++) {                // the stone mouth of the spring
    const a = Math.PI + 0.35 + i / 8 * (Math.PI - 0.7);
    if (Math.abs(i - 4) > 1) stone(HILL.x + Math.cos(a) * 4.0, RIVER.spring[1] - 0.9 + Math.sin(a) * 3.4, R(0.45, 0.8));
  }
  const landing = (x, z) => FERRY.stops.some(s => Math.hypot(x - s.jx, z - s.jz) < 4.5);
  const crossing = (x, z) => RIVER.crossings.some(c => Math.hypot(x - c.x, z - c.z) < c.r + 2);
  for (let i = 0; i < P.length - 1; i++) {     // along both banks of the river
    const [ax, az] = P[i], [bx, bz] = P[i + 1], len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
    for (let d = 6; d < len; d += 11) {
      const s = (i + d) % 2 ? 1 : -1, o = (RIVER.width / 2 + 1.0) * s, x = ax + dx * d - dz * o, z = az + dz * d + dx * o, r = 0.4 + ((i * 5 + d) % 4) * 0.14;
      if (landing(x, z) || crossing(x, z) || lakeSD(x, z) < 1.5) continue;
      stone(x, z, r);
      addObstacle(x, z, r * 0.8, r * 0.8, -0.6, r * 1.1);
      for (let k = 0; k < 4; k++) stone(x + R(-1.4, 1.4), z + R(-1.4, 1.4), R(0.09, 0.26));
    }
  }
  const quay = (x, z) => x > QUAY.x0 - 1 && x < QUAY.x1 + 1 && z > LAKE.z;
  const shore = (t, out) => {                  // a point on the lake's edge, t from 0 to 1 all the way round
    const w = LAKE.hw * 2, d = LAKE.hd * 2;
    let s = (t % 1) * 2 * (w + d);
    if (s < w) return [LAKE.x - LAKE.hw + s, LAKE.z - LAKE.hd - out];
    if ((s -= w) < d) return [LAKE.x + LAKE.hw + out, LAKE.z - LAKE.hd + s];
    if ((s -= d) < w) return [LAKE.x + LAKE.hw - s, LAKE.z + LAKE.hd + out];
    return [LAKE.x - LAKE.hw - out, LAKE.z + LAKE.hd - (s - w)];
  };
  for (let i = 0; i < 120; i++) {
    const [x, z] = shore(rnd(), R(0.5, 1.5));
    if (!onRoad(x, z, 0.8) && !quay(x, z) && !landing(x, z) && course(x, z).d > HALF + 1) stone(x, z, i % 7 ? R(0.09, 0.28) : R(0.36, 0.55));
  }
  for (const [key, list] of groups) {
    const [kind, n] = key.split(',');
    const o = inst((kind === 's' ? NATURE.stones : NATURE.pebbles)[n], NATURE.stoneMat, list);
    if (kind === 'p') dressing.push(o);
  }
  // the cairn by the market road is built of the same rock
  scene.traverse(o => {
    if (!o.isMesh || o.material !== mat.stone || o.geometry.type !== 'SphereGeometry' || !o.parent) return;
    if (Math.hypot(o.parent.position.x - 96, o.parent.position.z - 15) > 0.1) return;
    const r = o.geometry.parameters.radius;
    o.geometry = NATURE.stones[Math.round(r * 10) % 5];
    o.material = NATURE.stoneMat;
    o.scale.set(r * 1.1, r * 0.85, r * 1.1);
    o.userData.nature = true;
  });
  // things left lying on the summit rest on it
  for (const p of points) {
    if (p.mesh && p.mesh.position.y > HILL.height - 0.01 && p.mesh.position.y < HILL.height + 0.01 &&
        Math.abs(p.x - HILL.x) < 8 && Math.abs(p.z - HILL.z) < 8) p.mesh.position.y = natureGround(p.x, p.z);
  }

  // ==================== trees ====================
  // Each one takes a kind that fits where it stands: broad oaks in the open,
  // slim birches close to a house, pines out at the edges.
  const spots = NATURE.trees.map(([x, z, s], i) => {
    let room = 9, low = 9;                       // low: the space for a pine, whose branches start at the ground
    for (const o of obstacles) {
      if (o.tree || o.maxY < 2.4 || x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ) continue;
      room = Math.min(room, Math.hypot(Math.max(o.minX - x, 0, x - o.maxX), Math.max(o.minZ - z, 0, z - o.maxZ)) - 0.5);
    }
    low = room - 1.6;                            // leave the doors clear
    for (const o of roadRects) {
      const d = Math.hypot(Math.max(o.minX - x, 0, x - o.maxX), Math.max(o.minZ - z, 0, z - o.maxZ));
      room = Math.min(room, d + 0.6);
      low = Math.min(low, d - 2.6);              // and the pavement
    }
    for (const n of npcs) low = Math.min(low, Math.hypot(n.group.position.x - x, n.group.position.z - z) - 1);
    const h = NATURE.hash(Math.round(x), Math.round(z), 3), far = Math.max(Math.abs(x), Math.abs(z)) > 52;
    const wish = h < (far ? 0.45 : 0.12) ? [3, 2] : h < 0.6 ? [2] : [h < 0.8 ? 0 : 1, 2];
    const size = s * 0.92;
    let kind = wish.find(k => NATURE.kinds[k].lod[0].reach * size <= (k === 3 ? low : room)), scale = size;
    if (kind === undefined) { kind = 2; scale = Math.min(size, Math.max(size * 0.62, room / NATURE.kinds[2].lod[0].reach)); }
    O.position.set(x, natureGround(x, z), z);
    O.rotation.set(0, NATURE.hash(Math.round(x), Math.round(z), 8) * 6.28, 0);
    O.scale.setScalar(scale);
    O.updateMatrix();
    return { x, z, kind, m: O.matrix.clone() };
  });
  const stands = NATURE.kinds.map((k, n) => {
    const list = spots.filter(s => s.kind === n);
    return { list, lod: k.lod.map(g => [g.wood, g.leaf].map((geo, i) => {
      const o = new THREE.InstancedMesh(geo, k.mats[i], Math.max(1, list.length));
      o.castShadow = o.receiveShadow = true;
      o.frustumCulled = false;
      o.userData.nature = true;
      scene.add(o);
      return o;
    })) };
  });
  function sortTrees() {
    const reach = GFX.level > 1 ? 0 : GFX.level ? 34 : 55, end = gfx().fog[1];
    for (const s of stands) {
      const n = [0, 0];
      for (const t of s.list) {
        const d = Math.hypot(t.x - camera.position.x, t.z - camera.position.z);
        if (d > end) continue;
        const l = d < reach ? 0 : 1;
        for (const o of s.lod[l]) o.setMatrixAt(n[l], t.m);
        n[l]++;
      }
      s.lod.forEach((pair, l) => pair.forEach(o => { o.count = n[l]; o.visible = n[l] > 0; o.instanceMatrix.needsUpdate = true; }));
    }
  }

  // ==================== reeds, lilies and the grass on the ledges ====================
  {
    const tuft = (n, h, w, sp) => {
      const p = [], q = [];
      for (let i = 0; i < n; i++) {
        const a = i * 2.4, r = (0.03 + (i % 3) * 0.025) * sp, hh = h * (1 + (i % 4) * 0.26), x = Math.cos(a) * r, z = Math.sin(a) * r, wx = Math.sin(a) * w, wz = -Math.cos(a) * w;
        p.push(x - wx, 0, z - wz, x + wx, 0, z + wz, x * 2.2, hh, z * 2.2);
        q.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3));
      return g;
    };
    const blade = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
    blade.customProgramCacheKey = () => 'nature blade';
    blade.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); };
    const at = (x, y, z, s) => { O.position.set(x, y, z); O.rotation.set(0, R(0, 6.28), 0); O.scale.setScalar(s); O.updateMatrix(); return O.matrix.clone(); };
    const paint = (o, set) => { for (let i = 0; i < o.count; i++) o.setColorAt(i, set[i % set.length]); };
    const C = list => list.map(c => new THREE.Color(c));

    const ledge = [];
    for (let i = 0; i < 1500; i++) {
      const x = HILL.x + R(-16, 16), z = HILL.z + R(-16, 16), h = natureGround(x, z);
      const steep = Math.hypot(natureGround(x + 0.4, z) - h, natureGround(x, z + 0.4) - h);
      if (h > 0.05 && steep < 0.24 && landAt(LAND.sd, x, z) > 1.6) ledge.push(at(x, h - 0.02, z, R(0.75, 1.5)));
    }
    const ledges = inst(tuft(7, 0.17, 0.022, 1), blade, ledge, false);
    dressing.push(ledges);
    paint(ledges, C([0x5c9038, 0x82b454, 0x4c7c30, 0x9cc468]));

    const reeds = new Map(), heads = [], stalks = [];
    // Every place a launch passes through, there and back: nothing may grow up through
    // the deck. They swing wide on the bends, so this turns them just as ferry.js does.
    const launches = [];
    {
      const d0 = FERRY.stops[0].d, d1 = FERRY.stops[FERRY.stops.length - 1].d, step = 0.4;
      let turn = 0;
      for (let k = 0, n = Math.ceil((d1 - d0) / step); k <= n * 2 + 240; k++) {
        const back = k > n + 120, s = back ? d1 - (k - n - 120) * step : d0 + k * step, p = riverAt(Math.max(d0, Math.min(d1, s))), e = back ? -1 : 1;
        const want = Math.atan2(p.dx, p.dz) + (back ? Math.PI : 0) - turn;
        turn += Math.atan2(Math.sin(want), Math.cos(want)) * step / FERRY.speed * 3;
        launches.push([p.x - p.dz * FERRY_LANE * e, p.z + p.dx * FERRY_LANE * e, Math.sin(turn), Math.cos(turn)]);
      }
    }
    const inLane = (x, z) => launches.some(([a, b, s, c]) => {
      const dx = x - a, dz = z - b, on = dx * s + dz * c;
      return on > -4.3 && on < 3.7 && Math.abs(dx * c - dz * s) < 1.7;
    });
    const bed = (cx, cz, n, sp) => {
      for (let i = 0; i < n; i++) {
        let x = cx + R(-sp, sp), z = cz + R(-sp, sp);
        const w = landAt(LAND.sd, x, z);
        if (w < -1.1 || w > 0.8 || onRoad(x, z, 0.3) || quay(x, z) || landing(x, z)) continue;
        const s = R(0.75, 1.25);
        if (inLane(x, z)) {                        // stands at the water's edge instead
          const c = course(x, z), side = Math.sign((x - c.x) * c.tz - (z - c.z) * c.tx), out = HALF + (s - 0.75) * 1.7 - c.d;
          x += c.tz * side * out; z -= c.tx * side * out;
          if (inLane(x, z) || onRoad(x, z, 0.3) || landAt(LAND.sd, x, z) > 1.1) { R(0, 1); continue; }
        }
        const y = natureGround(x, z), k = Math.floor(x / 90) + ',' + Math.floor(z / 90);
        (reeds.get(k) || reeds.set(k, []).get(k)).push(at(x, y, z, s));
        if (i % 3) continue;
        O.rotation.set(0, 0, 0);
        O.position.set(x, y + 1.82 * s, z); O.updateMatrix(); heads.push(O.matrix.clone());
        O.position.y = y + 0.9 * s; O.updateMatrix(); stalks.push(O.matrix.clone());
      }
    };
    for (let i = 0; i < 26; i++) {
      const [x, z] = shore((i + rnd() * 0.6) / 26, 0.2);
      if (course(x, z).d > HALF + 2.5) bed(x, z, 34, 2.1);
    }
    for (let i = 0; i < P.length - 1; i++) {
      const [ax, az] = P[i], [bx, bz] = P[i + 1], len = Math.hypot(bx - ax, bz - az);
      for (let d = 14; d < len - 4; d += 23) {
        const s = Math.round(d + i) % 2 ? 1 : -1, x = ax + (bx - ax) * d / len - (bz - az) / len * HALF * s, z = az + (bz - az) * d / len + (bx - ax) / len * HALF * s;
        if (!crossing(x, z) && lakeSD(x, z) > 2) bed(x, z, 26, 1.7);
      }
    }
    const reedC = C([0x6d8c3c, 0x86a04a, 0x587a34, 0xa3a558]), reedG = tuft(9, 1.05, 0.03, 2.6);
    for (const list of reeds.values()) { const o = inst(reedG, blade, list, false); dressing.push(o); paint(o, reedC); }
    // (they go when the blades do, or bare stalks are left standing)
    dressing.push(inst(new THREE.CapsuleGeometry(0.045, 0.26, 2, 6), new THREE.MeshLambertMaterial({ color: 0x5b3a20 }), heads, false));
    dressing.push(inst(new THREE.CylinderGeometry(0.012, 0.016, 1.8, 4), new THREE.MeshLambertMaterial({ color: 0x7c8f45 }), stalks, false));

    // lilies keep to the four corners, clear of the lanes
    const pad = new THREE.CircleGeometry(0.34, 14, 0.25, 5.8), pads = [], blooms = [];
    pad.rotateX(-Math.PI / 2);
    for (const [cx, cz] of [[-22, -17.6], [21.5, -17.8], [-21.5, 17.4], [20.5, 17.6]]) for (let i = 0; i < 18; i++) {
      const x = LAKE.x + cx + R(-2.4, 2.4), z = LAKE.z + cz + R(-1.2, 1.2);
      if (landAt(LAND.sd, x, z) > -0.5) continue;
      pads.push(at(x, WATER_Y + 0.02 + i * 0.0008, z, R(0.6, 1.2)));
      if (i % 6 === 0) blooms.push(at(x, WATER_Y + 0.05, z, 1));
    }
    paint(inst(pad, new THREE.MeshLambertMaterial(), pads, false), C([0x4d7f38, 0x5f9444, 0x3f6d34]));
    const pet = [];
    for (let k = 0; k < 14; k++) {
      const a = k * 2.4, r = k < 8 ? 0.17 : 0.09, y = k < 8 ? 0.06 : 0.14;
      pet.push(Math.cos(a - 0.3) * 0.05, 0, Math.sin(a - 0.3) * 0.05, Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(a + 0.3) * 0.05, 0, Math.sin(a + 0.3) * 0.05);
    }
    const bloom = new THREE.BufferGeometry();
    bloom.setAttribute('position', new THREE.Float32BufferAttribute(pet, 3));
    bloom.computeVertexNormals();
    inst(bloom, new THREE.MeshLambertMaterial({ color: 0xf7dfe8, side: THREE.DoubleSide }), blooms, false);
  }

  // ==================== the rowing course ====================
  // Lanes marked by strings of small buoys: red over the first and last stretch,
  // yellow between, with a big striped buoy at each corner of every lane and the
  // lane's number floating behind its start.
  const bobbing = [];
  {
    // glossy paint, so they catch the sun and take the colour of the sky from above
    const gloss = o => new THREE.MeshPhongMaterial({ shininess: 90, specular: 0x8a8a8a, ...o });
    const x0 = LAKE.x - ROW.half, x1 = LAKE.x + ROW.half, lines = ROW.lanes + 1;
    const lineZ = i => LAKE.z + (i - ROW.lanes / 2) * ROW.gap;
    const small = [[], []], rings = [], ropes = [];
    for (let i = 0; i < lines; i++) {
      for (let x = x0 + 2; x < x1 - 1; x += 2) {
        small[x < x0 + 9 || x > x1 - 9 ? 0 : 1].push([x, lineZ(i)]);
        rings.push([x, lineZ(i), 0.34]);
      }
      O.position.set(LAKE.x, WATER_Y + 0.025, lineZ(i)); O.rotation.set(0, 0, Math.PI / 2); O.scale.setScalar(1); O.updateMatrix(); ropes.push(O.matrix.clone());
    }
    const big = [];
    for (let i = 0; i < lines; i++) for (const x of [x0, x1]) { big.push([x, lineZ(i)]); rings.push([x, lineZ(i), 0.85]); }
    const set = (geo, material, list) => {
      const o = inst(geo, material, list.map(([x, z]) => { O.position.set(x, WATER_Y, z); O.rotation.set(0, 0, 0); O.scale.setScalar(1); O.updateMatrix(); return O.matrix.clone(); }));
      bobbing.push({ o, list });
    };
    const ball = new THREE.SphereGeometry(0.15, 12, 8);
    ball.translate(0, 0.05, 0);
    set(ball, gloss({ color: 0xd8342c }), small[0]);
    set(ball, gloss({ color: 0xf2b21c }), small[1]);
    // the big ones: a fat striped body, a collar and a little mast
    const prof = (pts, y = 0) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 18); g.translate(0, y, 0); return g; };
    set(prof([[0.05, -0.2], [0.3, -0.16], [0.4, 0], [0.4, 0.14]]), gloss({ color: 0xe8541c }), big);
    set(prof([[0.4, 0.14], [0.37, 0.27], [0.32, 0.38]]), gloss({ color: 0xf6f4ee }), big);
    set(prof([[0.32, 0.38], [0.22, 0.54], [0.09, 0.62], [0.07, 0.95], [0, 0.97]]), gloss({ color: 0xe8541c }), big);
    // a rubber fender round the middle and a lamp on top
    const fender = new THREE.TorusGeometry(0.405, 0.024, 8, 24);
    fender.rotateX(Math.PI / 2); fender.translate(0, 0.06, 0);
    set(fender, gloss({ color: 0x24262a, shininess: 20 }), big);
    set(prof([[0.085, 0.93], [0.085, 0.96], [0.055, 0.965], [0.058, 1.02], [0.035, 1.06], [0, 1.07]]), gloss({ color: 0xffc24a, emissive: 0x7a4408 }), big);
    // what the water does round each: a soft dark reflection and a bright rim
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 8, 32, 32, 31);
    g.addColorStop(0, 'rgba(20,40,44,.75)'); g.addColorStop(0.5, 'rgba(24,48,52,.5)'); g.addColorStop(0.62, 'rgba(225,240,240,.55)'); g.addColorStop(0.75, 'rgba(225,240,240,.12)'); g.addColorStop(1, 'rgba(225,240,240,0)');
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    const map = new THREE.CanvasTexture(cv);
    map.colorSpace = THREE.SRGBColorSpace;
    const disc = new THREE.PlaneGeometry(2, 2);
    disc.rotateX(-Math.PI / 2);
    inst(disc, new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false }), rings.map(([x, z, r]) => { O.position.set(x, WATER_Y + 0.015, z); O.rotation.set(0, 0, 0); O.scale.setScalar(r); O.updateMatrix(); return O.matrix.clone(); }), false).renderOrder = 1;
    inst(new THREE.CylinderGeometry(0.018, 0.018, ROW.half * 2, 4), new THREE.MeshLambertMaterial({ color: 0xd8d2bc }), ropes, false);

    // numbered floats behind the start, readable from the boats and from the bank
    // At the east end the ferry comes in across lanes 2 to 4 (ferry.js), so their floats keep
    // out of its way, off to one side where a boat in the lane passes them too.
    const aside = { 1: [200.2, -1.6], 2: [199.6, 1.6], 3: [199.8, 1.6] };
    for (let i = 0; i < ROW.lanes; i++) {
      const v = document.createElement('canvas');
      v.width = v.height = 128;
      const t = v.getContext('2d');
      t.fillStyle = '#f6f4ee'; t.fillRect(0, 0, 128, 128);
      t.strokeStyle = '#17324a'; t.lineWidth = 10; t.strokeRect(5, 5, 118, 118);
      t.fillStyle = '#17324a'; t.font = 'bold 92px Georgia, serif'; t.textAlign = 'center'; t.textBaseline = 'middle';
      t.fillText(String(i + 1), 64, 70);
      const face = new THREE.CanvasTexture(v);
      face.colorSpace = THREE.SRGBColorSpace;
      const side = new THREE.MeshLambertMaterial({ color: 0x17324a }), front = new THREE.MeshLambertMaterial({ map: face });
      const [ex, ez] = aside[i] || [LAKE.x + LAKE.hw - 0.6, 0];
      for (const [x, y, dz] of [[LAKE.x - LAKE.hw + 2.6, 0.62, 0], [ex, 0.62, ez]]) {
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.8, 0.8), [front, front, side, side, side, side]);
        board.position.set(x, WATER_Y + y, ROW.z(i) + dz);
        const raft = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 1.2), mat.woodL);
        raft.position.set(x, WATER_Y + 0.08, ROW.z(i) + dz);
        for (const m of [board, raft]) { m.castShadow = true; m.userData.nature = true; scene.add(m); }
      }
    }
  }

  // ==================== every frame ====================
  const DAYLIGHT = 0.95 * 0.75 + 1.8 * 0.72 * 0.8;      // how bright a clear noon is, for scale
  let frame = 0, level = -1, face = 6, waited = 1e9, hideForCube = null;
  const fogWas = new THREE.Color(), skyWas = new THREE.Color(), cubeSky = new THREE.Color();
  // Has the light changed since the reflection was last drawn? At noon it stands
  // still for hours; at dusk, or when a bench runs the clock on, it goes fast.
  const staleCube = () => {
    const f = scene.fog.color;
    return waited > 0.4 && Math.max(Math.abs(f.r - cubeSky.r), Math.abs(f.g - cubeSky.g), Math.abs(f.b - cubeSky.b)) > 0.02;
  };
  function drawCube(dt) {
    waited += dt;
    const close = Math.hypot(pos.x - LAKE.x, pos.z - LAKE.z) < 120;
    if (GFX.level > 1) { shared.uCube.value = 0; return; }
    if (!close || GFX.frame < 60) return;
    if (face > 5) { if (waited < 45 && !staleCube()) return; waited = 0; face = 0; cubeSky.copy(scene.fog.color); }
    if (!hideForCube) {
      hideForCube = [boat.mesh, ...sheets];
      scene.traverse(o => { if (o.isSprite || o.isPoints) hideForCube.push(o); });
    }
    // one side of the picture a frame, so there is never a hitch
    const shown = hideForCube.map(o => o.visible), sh = renderer.shadowMap, auto = sh.autoUpdate, due = sh.needsUpdate, target = renderer.getRenderTarget();
    hideForCube.forEach(o => { o.visible = false; });
    sh.autoUpdate = sh.needsUpdate = false;
    cube.texture.generateMipmaps = face === 5;
    renderer.setRenderTarget(cube, face);
    // three.js leaves these two unconverted for a target, so do it here
    const fog = scene.fog.color, sky = scene.background;
    fogWas.copy(fog); skyWas.copy(sky);
    fog.convertLinearToSRGB(); sky.convertLinearToSRGB();
    renderer.render(scene, eye.children[face]);
    fog.copy(fogWas); sky.copy(skyWas);
    renderer.setRenderTarget(target);
    hideForCube.forEach((o, i) => { o.visible = shown[i]; });
    sh.autoUpdate = auto; sh.needsUpdate = due;
    if (++face > 5) shared.uCube.value = 1;
  }
  function showDressing() {
    for (const o of dressing) {
      const c = o.boundingSphere.center;
      o.visible = GFX.level < 3 && Math.hypot(c.x - camera.position.x, c.z - camera.position.z) - o.boundingSphere.radius < 80;
    }
  }
  const lit = shared.uLight.value, sunny = new THREE.Color();
  window.natureLevel = () => {                    // the simpler rock and grass of the lower graphics levels
    if (level !== GFX.level) {
      if (level > 1 !== GFX.level > 1) for (const m of [NATURE.stoneMat, NATURE.hillMat, NATURE.bankMat]) {
        if (GFX.level > 1) m.defines = { ...m.defines, NATURE_LITE: 1 };
        else if (m.defines) delete m.defines.NATURE_LITE;
        m.needsUpdate = true;
      }
      if (level > 1 !== GFX.level > 1 && GFX.frame) warmShaders();
      level = GFX.level;
      frame = 0;
    }
  };
  window.natureTick = dt => {
    NATURE.time.value += dt;
    const t = NATURE.time.value;
    natureLevel();
    if (frame++ % 12 === 0) { sortTrees(); showDressing(); }
    // the water has no lamps of its own: it is lit by whatever the sky is doing
    const hemi = natureTick.hemi || (natureTick.hemi = scene.children.find(o => o.isHemisphereLight));
    const k = sun.intensity * DAY.dir.y * 0.8;
    lit.copy(hemi.color).multiplyScalar(hemi.intensity * 0.75).add(sunny.copy(sun.color).multiplyScalar(k)).multiplyScalar(1 / DAYLIGHT);
    shared.uSky.value.copy(scene.fog.color);
    shared.uSun.value.copy(sun.color).multiplyScalar(Math.min(1, sun.intensity / 1.8));
    shared.uDir.value.copy(DAY.dir);
    shared.uFill.value = RIVER.flowing ? Math.min(RIVER.fillDist, 1e4) : 0;
    const falls = RIVER.flowing && RIVER.fillDist > CASCADE_DIST && Math.hypot(pos.x - HILL.x, pos.z - HILL.z) < 90;
    for (const s of mist) {
      s.visible = falls;
      if (!falls) continue;
      const f = (s.userData.o + t * 0.16) % 1;
      s.position.set(HILL.x + s.userData.x * (1 + f * 0.5), 0.1 + f * 1.6, foot + 0.4 + f * 1.2);
      s.scale.setScalar(1 + f * 2);
      s.material.opacity = 0.26 * Math.sin(f * Math.PI) * (1 - 0.7 * DAY.night);
    }
    if (Math.hypot(pos.x - LAKE.x, pos.z - LAKE.z) < 70) for (const { o, list } of bobbing) {
      list.forEach(([x, z], i) => {
        O.position.set(x, WATER_Y + Math.sin(t * 1.5 + x * 0.7 + z) * 0.03 - underShell(x, z), z);   // a hull pushes them under
        O.rotation.set(Math.sin(t * 1.1 + z + x) * 0.09, 0, Math.sin(t * 1.3 + x) * 0.09);
        O.scale.setScalar(1); O.updateMatrix(); o.setMatrixAt(i, O.matrix);
      });
      o.instanceMatrix.needsUpdate = true;
    }
    drawCube(dt);
  };
}
