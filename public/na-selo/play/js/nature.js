// nature.js — Bark, leaves, rock, pebbles and water: the paint and the models
// Part of Na Selo. Files share one global scope and load in order (see index.html).
//
// This file only makes the parts. landscape.js, which loads once the village and
// the park are standing, works out the shape of the land and puts them in place.
//   NATURE.trees            [x, z, size] of every tree (see buildTree in world.js)
//   NATURE.stone(r)         a loose stone with its own texture, for things that roll
//   NATURE.ground(x, z)     how high the hill or the river bed stands here
'use strict';

const NATURE = (() => {
  // ---------- noise ----------
  let seed = 4242;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const R = (a, b) => a + rnd() * (b - a);
  const hash = (x, y, s = 0) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const mod = (a, n) => ((a % n) + n) % n;
  function vnoise(x, y, per = 1 << 20, s = 0) {
    const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const h = (a, b) => hash(mod(a, per), mod(b, per), s);
    const a = h(ix, iy), b = h(ix + 1, iy), c = h(ix, iy + 1), d = h(ix + 1, iy + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  function fbm(x, y, per, oct = 5, s = 0) {
    let v = 0, a = 0.5, t = 0;
    for (let i = 0; i < oct; i++) { v += a * vnoise(x, y, per, s + i); t += a; a *= 0.5; x *= 2; y *= 2; per *= 2; }
    return v / t;
  }
  function worley(x, y, per, s) {          // nearest, second nearest, cell tone
    const ix = Math.floor(x), iy = Math.floor(y); let a = 9, b = 9, id = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const cx = mod(ix + i, per), cy = mod(iy + j, per);
      const d = Math.hypot(ix + i + hash(cx, cy, s) - x, iy + j + hash(cx, cy, s + 1) - y);
      if (d < a) { b = a; a = d; id = hash(cx, cy, s + 2); } else if (d < b) b = d;
    }
    return [a, b, id];
  }
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const mix = (a, b, t) => a + (b - a) * t;

  // ---------- textures, all painted in code ----------
  function dataTex(S, fn, srgb) {
    // one plain tone to begin with; the detail is worked out once the game is running (see later.js)
    const d = new Uint8Array(S * S * 4), mean = [0, 0, 0, 0], row = y => {
      for (let x = 0, i = y * S * 4; x < S; x++) { const c = fn(x / S, y / S, x, y); for (let k = 0; k < 4; k++) d[i++] = clamp(c[k] ?? 1) * 255; }
    };
    for (let i = 0; i < 64; i++) { const x = (i * 37 + 11) % S, y = (i * 101 + 5) % S, c = fn(x / S, y / S, x, y); for (let k = 0; k < 4; k++) mean[k] += clamp(c[k] ?? 1) * 255 / 64; }
    for (let i = 0; i < d.length; i++) d[i] = mean[i & 3];
    LATER.add(null, function* () { for (let y = 0; y < S; y++) { row(y); if (y % 4 === 3) yield; } t.needsUpdate = true; });
    const t = new THREE.DataTexture(d, S, S);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true; return t;
  }
  // rock: r = tone, g = height, b = lichen
  const rockTex = dataTex(512, (u, v) => {
    const wx = fbm(u * 4, v * 4, 4, 3, 30) * 0.7, wy = fbm(u * 4, v * 4, 4, 3, 40) * 0.7;
    const w = worley(u * 4 + wx, v * 4 + wy, 4, 50), w2 = worley(u * 11 + wx * 2, v * 11 + wy * 2, 11, 60);
    const crack = mix(1, ss(0, 0.1, w[1] - w[0]), ss(0.35, 0.6, fbm(u * 3, v * 3, 3, 3, 70))), fine = ss(0, 0.1, w2[1] - w2[0]);
    const f = fbm(u * 8, v * 8, 8, 6, 1), g = fbm(u * 64, v * 64, 64, 2, 9);
    // each block of stone has a tone and a height of its own, which meet half way at the
    // joints: a sudden step there shows as a staircase of pixels close up
    const own = 0.5 + (w[2] - 0.5) * ss(0, 0.2, w[1] - w[0]);
    const h = (0.25 + 0.4 * f + 0.25 * own + 0.1 * g) * mix(0.72, 1, crack) * mix(0.96, 1, fine);
    return [0.28 + 0.5 * f + 0.14 * (own - 0.5) + 0.2 * (g - 0.5) - 0.13 * (1 - crack) - 0.03 * (1 - fine), h, fbm(u * 6, v * 6, 6, 5, 77)];
  });
  // pebbles: r = tone, g = height, b = warmth
  const pebTex = dataTex(512, (u, v) => {
    const a = worley(u * 20, v * 20, 20, 3), b = worley(u * 46, v * 46, 46, 13);
    const da = clamp(1 - a[0] * 1.75), big = a[2] > 0.45 && da > 0.12;
    const w = big ? a : b, d = big ? Math.sqrt(da) : 0.6 * Math.sqrt(clamp(1 - b[0] * 1.5));
    return [0.3 + 0.45 * w[2] * d + 0.25 * d, d, hash(Math.floor(w[2] * 9999), 5)];
  });
  // ripples: slope in r and g, height in b
  const ripTex = (() => {
    const S = 256, h = new Float32Array(S * S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const f = fbm(x / S * 6, y / S * 6, 6, 4, 90), g = fbm(x / S * 10, y / S * 10, 10, 3, 97);
      h[y * S + x] = (1 - Math.abs(f * 2 - 1)) * 0.6 + g * 0.4;
    }
    const at = (x, y) => h[mod(y, S) * S + mod(x, S)];
    return dataTex(S, (u, v, x, y) => [0.5 + (at(x + 1, y) - at(x - 1, y)) * 5, 0.5 + (at(x, y + 1) - at(x, y - 1)) * 5, at(x, y)]);
  })();
  const barkTex = dataTex(256, (u, v) => {
    const w = worley(u * 9 + fbm(u * 4, v * 4, 4, 3, 5), v * 3, 9 * 1, 21);
    const ridge = Math.abs(fbm(u * 12, v * 3, 12, 4, 7) * 2 - 1), c = 0.35 + 0.65 * ss(0, 0.32, ridge + (w[1] - w[0]) * 0.25), n = fbm(u * 32, v * 16, 16, 3, 3);
    const k = c * (0.65 + 0.6 * n), m = ss(0.58, 0.75, fbm(u * 4, v * 4, 4, 4, 60)) * 0.45;
    return [mix(0.47 * k, 0.33 * k, m), mix(0.36 * k, 0.42 * k, m), mix(0.26 * k, 0.17 * k, m)];
  }, true);
  const birchTex = dataTex(256, (u, v) => {
    const n = fbm(u * 6, v * 24, 6, 4, 8), dash = ss(0.62, 0.7, fbm(u * 4, v * 32, 4, 3, 18)), k = 0.78 + 0.25 * n;
    return [mix(k, 0.16, dash), mix(k * 0.98, 0.14, dash), mix(k * 0.92, 0.12, dash)];
  }, true);
  function leafTex(draw, tint) {
    const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S;
    const c = cv.getContext('2d', { willReadFrequently: true }); draw(c, S);
    const im = c.getImageData(0, 0, S, S).data;
    // give the clear pixels leaf colour too, so far-off leaves do not get dark rims
    for (let i = 0; i < im.length; i += 4) if (im[i + 3] < 30) { im[i] = tint[0]; im[i + 1] = tint[1]; im[i + 2] = tint[2]; }
    const t = new THREE.DataTexture(new Uint8Array(im.buffer), S, S);
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t;
  }
  const broad = (n, L, W, hue) => (c, S) => {
    c.lineWidth = 2; c.strokeStyle = '#4b3a22';
    for (let i = 0; i < 9; i++) { const a = i * 0.7; c.beginPath(); c.moveTo(S / 2, S / 2); c.lineTo(S / 2 + Math.cos(a) * S * 0.36, S / 2 + Math.sin(a) * S * 0.36); c.stroke(); }
    for (let i = 0; i < n; i++) {
      const r = Math.sqrt(rnd()) * S * 0.41, a = rnd() * 6.28, l = L * R(0.75, 1.2), g = i / n;
      c.save(); c.translate(S / 2 + Math.cos(a) * r, S / 2 + Math.sin(a) * r); c.rotate(a + R(-1, 1));
      c.fillStyle = `hsl(${hue + R(-9, 9)} ${R(38, 54)}% ${20 + g * 20 + R(-3, 3)}%)`;
      c.beginPath(); c.moveTo(-l / 2, 0); c.quadraticCurveTo(0, -W, l / 2, 0); c.quadraticCurveTo(0, W, -l / 2, 0); c.fill();
      c.strokeStyle = 'rgba(215,235,150,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-l / 2, 0); c.lineTo(l / 2, 0); c.stroke();
      c.restore();
    }
  };
  const oakLeaf = leafTex(broad(120, 34, 13, 98), [62, 100, 38]);
  const birchLeaf = leafTex(broad(120, 24, 11, 82), [104, 132, 50]);
  const needle = leafTex((c, S) => {            // one drooping bough, stem at the bottom edge
    c.lineCap = 'round';
    const twig = (x, y, a, len, w) => {
      const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
      c.strokeStyle = '#4a3520'; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke();
      for (let i = 0; i < len * 1.1; i++) {
        const t = i / (len * 1.1), px = x + (ex - x) * t, py = y + (ey - y) * t, s = i % 2 ? 1 : -1, b = a + s * R(0.5, 0.95), l = R(12, 19) * (1.1 - t * 0.5);
        c.strokeStyle = `hsl(${R(118, 145)} ${R(28, 42)}% ${R(17, 34)}%)`; c.lineWidth = 2.2;
        c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(b) * l, py + Math.sin(b) * l); c.stroke();
      }
    };
    for (let i = 1; i < 8; i++) for (const s of [-1, 1]) twig(S / 2, i * 27, Math.PI / 2 + s * 0.95, (9 - i) * 13.5, 2);
    twig(S / 2, 0, Math.PI / 2, 236, 4);
  }, [38, 68, 40]);

  // ---------- materials ----------
  const NEED = `uniform sampler2D tRock,tPeb;varying vec3 vWP;varying vec3 vWN;vec2 gD;
  vec4 tri(sampler2D t,vec3 p,vec3 n){vec3 w=pow(abs(n),vec3(5.));w/=w.x+w.y+w.z;return texture2D(t,p.zy)*w.x+texture2D(t,p.xz)*w.y+texture2D(t,p.xy)*w.z;}
  float hA;float rockH(vec3 p,vec3 n){return tri(tRock,p*.21,n).g;}
  vec3 rockCol(vec3 p,vec3 n,out float h){vec4 a=tri(tRock,p*.21,n),b=tri(tRock,p*.83+.37,n);hA=a.g;h=a.g*.7+b.g*.3;float t=a.r*.62+b.r*.38;
   vec3 c=mix(vec3(.085,.08,.075),vec3(.47,.445,.40),smoothstep(.12,.78,t));
   c=mix(c,c*vec3(1.18,1.,.78),smoothstep(.45,.62,a.b)*.7);
   c=mix(c,vec3(.44,.45,.30),smoothstep(.60,.70,b.b)*.4);return c;}
  vec3 mossCol(vec3 p){float m=texture2D(tRock,p.xz*.9).r;return mix(vec3(.055,.10,.022),vec3(.19,.27,.07),smoothstep(.2,.7,m));}`;
  const BUMP = `{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);
   float fd=smoothstep(90.,15.,length(vViewPosition));vec3 g=sign(dt)*(gD.x*r1+gD.y*r2)*fd;normal=normalize(abs(dt)*normal-g);}`;
  const time = { value: 0 };
  function nature(mat, key, vert, frag) {
    mat.customProgramCacheKey = () => 'nature ' + key;
    mat.userData.nature = true;            // painted by its own shader, so never merged (see perf.js)
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, { tRock: { value: rockTex }, tPeb: { value: pebTex }, tLawn: { value: lawnMat.map } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;varying vec3 vWN;' + vert[0])
        .replace('#include <project_vertex>', `#include <project_vertex>
        {vec4 w=vec4(transformed,1.);vec3 nn=objectNormal;
        #ifdef USE_INSTANCING
        w=instanceMatrix*w;nn=mat3(instanceMatrix)*nn;
        #endif
        vWP=(modelMatrix*w).xyz;vWN=normalize(mat3(modelMatrix)*nn);}` + vert[1]);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NEED + frag[0])
        .replace('#include <color_fragment>', frag[1]).replace('#include <normal_fragment_maps>', '#ifndef NATURE_LITE\n' + BUMP + '\n#endif');
    };
    return mat;
  }
  // NATURE_LITE, set on the lower graphics levels, leaves out the fine relief
  const rockFrag = (scale, moss) => `{vec3 n=normalize(vWN);float h;vec3 q=vWP*${scale};vec3 c=rockCol(q,n,h);
   ${moss ? 'float m=smoothstep(.55,.9,n.y+(h-.5)*.9);c=mix(c,mossCol(vWP),m*.8);' : ''}diffuseColor.rgb=c;
   #ifndef NATURE_LITE
   gD=vec2(rockH(q+dFdx(q),n)-hA,rockH(q+dFdy(q),n)-hA)*.32;
   #endif
   }`;
  const stoneMat = nature(new THREE.MeshLambertMaterial(), 'stone', ['', ''], ['', rockFrag('1.5', true)]);
  // a stone that rolls carries its pattern round with it
  const rollMat = nature(new THREE.MeshLambertMaterial(), 'roll', ['', 'vWP=position*1.1;vWN=normalize(normal);'], ['', rockFrag('1.0', false)]);
  // hill, banks and river bed in one: rock where it is steep, pebbles by the water,
  // lawn elsewhere. The banks have no steep parts, so theirs leaves the rock out.
  const land = hill => nature(new THREE.MeshLambertMaterial(), 'land ' + hill, ['attribute float aSd;varying float vSd;', 'vSd=aSd;'],
    ['uniform sampler2D tLawn;varying float vSd;', `{${hill ? 'vec3 n=normalize(vWN);float h;vec3 rk=rockCol(vWP,n,h);' : ''}
   vec2 g=vec2(vWP.x,-vWP.z)/9.;vec3 gr=texture2D(tLawn,g).rgb;gr*=.35+.65*texture2D(tLawn,g*.137+.31).g/.33;
   vec3 ev=texture2D(tLawn,g,15.).rgb;ev*=.35+.65*ev.g/.33;gr=mix(gr,ev,.92*smoothstep(20.,95.,length(vViewPosition)));
   gr=mix(gr,gr*vec3(1.05,.93,.72),smoothstep(.15,.7,vWP.y)*.6);
   float nz=texture2D(tRock,vWP.xz*.13).r-.5;
   float w=${hill ? 'smoothstep(.86,.70,n.y+nz*.35+(h-.45)*.22)*smoothstep(.0,.35,vWP.y)' : '0.'};
   vec4 p=texture2D(tPeb,vWP.xz*.42),p2=texture2D(tPeb,vWP.xz*.13+.2);
   vec3 pb=mix(vec3(.26,.225,.17),vec3(.56,.49,.37),p.r)*mix(vec3(.88,.95,1.05),vec3(1.12,1.,.84),p.b)*(.8+.4*p2.r);
   float s=smoothstep(1.45,.9,vSd+nz*.9+(p.g-.5)*.35);
   pb*=mix(1.,.62,smoothstep(.6,.1,vSd));
   vec3 c=mix(gr,pb,s*(1.-w));${hill ? 'c=mix(c,rk,w);' : ''}c*=mix(1.,.72,w*smoothstep(1.4,.0,vWP.y));diffuseColor.rgb=c;
   #ifndef NATURE_LITE
   vec2 pu=vWP.xz*.42;gD=vec2(texture2D(tPeb,pu+dFdx(pu)).g-p.g,texture2D(tPeb,pu+dFdy(pu)).g-p.g)*.05*s;
   ${hill ? `gD=mix(gD,vec2(rockH(vWP+dFdx(vWP),n)-hA,rockH(vWP+dFdy(vWP),n)-hA)*.56,w);` : ''}
   #endif
   }`]);

  // ---------- stones ----------
  function rockGeo(cuts, detail) {
    const g0 = new THREE.IcosahedronGeometry(1, detail), p = g0.attributes.position, planes = [], s = Math.floor(rnd() * 999);
    for (let i = 0; i < cuts; i++) planes.push([new THREE.Vector3(R(-1, 1), R(-0.8, 1), R(-1, 1)).normalize(), R(0.55, 0.86)]);
    const ids = new Map(), P = [], I = [], v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); const key = v.toArray().map(a => Math.round(a * 1e3)).join();
      if (!ids.has(key)) {
        ids.set(key, P.length / 3);
        for (const [n, d] of planes) { const o = v.dot(n) - d; if (o > 0) v.addScaledVector(n, -o * 0.94); }
        v.multiplyScalar(1 + (fbm(v.x * 2 + v.z + 20, v.y * 2 - v.z + 20, undefined, 4, s) - 0.5) * 0.28);
        P.push(v.x, v.y, v.z);
      }
      I.push(ids.get(key));
    }
    const g = new THREE.BufferGeometry(); g.setIndex(I); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
  }
  const stones = [9, 12, 8, 14, 10].map(c => rockGeo(c, 4)), pebbles = [8, 10].map(c => rockGeo(c, 2));
  function stone(r, shape = Math.random()) {
    const m = new THREE.Mesh(stones[Math.floor(shape * stones.length)], rollMat);
    m.scale.setScalar(r);
    m.castShadow = true;
    m.userData.nature = true;
    return m;
  }

  // ---------- trees ----------
  // Every kind is built twice from the same dice: in full for close by, and with
  // fewer, bigger clusters of leaves for further off.
  class Build {
    constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
    tube(pts, rad, seg = 9, uv = 1.2) {
      const base = this.p.length / 3, N = pts.length, a = new THREE.Vector3(), b = new THREE.Vector3(), t = new THREE.Vector3(); let len = 0;
      for (let k = 0; k < N; k++) {
        t.subVectors(pts[Math.min(k + 1, N - 1)], pts[Math.max(k - 1, 0)]).normalize(); a.set(1, 0, 0.01).cross(t).normalize(); b.crossVectors(t, a); if (k) len += pts[k].distanceTo(pts[k - 1]);
        for (let s = 0; s <= seg; s++) {
          const q = s / seg * 6.2832, r = rad(k / (N - 1), q), cx = Math.cos(q), sy = Math.sin(q);
          const nx = a.x * cx + b.x * sy, ny = a.y * cx + b.y * sy, nz = a.z * cx + b.z * sy;
          this.p.push(pts[k].x + nx * r, pts[k].y + ny * r, pts[k].z + nz * r); this.n.push(nx, ny, nz); this.u.push(s / seg * 2, len * uv); this.c.push(1, 1, 1);
        }
      }
      for (let k = 0; k < N - 1; k++) for (let s = 0; s < seg; s++) { const q = base + k * (seg + 1) + s; this.i.push(q, q + 1, q + seg + 1, q + 1, q + seg + 2, q + seg + 1); }
    }
    card(o, x, y, n, c) {      // a leafy square: centre, two half-sides, one soft normal, shade
      const b = this.p.length / 3;
      for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { this.p.push(o.x + x.x * s + y.x * t, o.y + x.y * s + y.y * t, o.z + x.z * s + y.z * t); this.n.push(n.x, n.y, n.z); this.u.push((s + 1) / 2, (t + 1) / 2); this.c.push(c[0], c[1], c[2]); }
      this.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    geo() { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(this.i); return g; }
  }
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const flare = r0 => (t, q) => r0 * (1 - t * 0.62) * (1 + Math.exp(-t * 14) * (0.75 + 0.45 * Math.sin(q * 5 + 1)));
  let clumpNo = 0;
  function clump(L, c, r, n, size, mid, low, high, far) {
    const was = seed;
    seed = 977 + clumpNo++ * 131;          // its own dice, so near and far share a skeleton
    if (far) { n = Math.ceil(n * 0.3); size *= 1.7; }
    for (let i = 0; i < n; i++) {
      const d = V(R(-1, 1), R(-0.75, 1), R(-1, 1)).normalize(), k = Math.cbrt(R(0.3, 1));
      const o = c.clone().add(V(d.x * r * k, d.y * r * 0.78 * k, d.z * r * k));
      const f = d.clone().add(V(R(-0.7, 0.7), R(-0.5, 0.7), R(-0.7, 0.7))).normalize();
      const x = V(f.z, 0.01, -f.x).normalize(), y = V(0, 0, 0).crossVectors(f, x), a = R(0, 6.28), s = size * R(0.75, 1.2);
      const x2 = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y, Math.sin(a));
      const y2 = y.multiplyScalar(Math.cos(a)).addScaledVector(x, -Math.sin(a));
      const nn = o.clone().sub(mid).normalize().multiplyScalar(0.8).add(d.multiplyScalar(0.5)).add(V(0, 0.45, 0)).normalize();
      const ao = mix(0.9, 1.3, ss(low, high, o.y)) * mix(0.72, 1.08, k) * R(0.88, 1.1);
      L.card(o, x2.multiplyScalar(s), y2.multiplyScalar(s), nn, [ao * R(0.94, 1.1), ao, ao * 0.92]);
    }
    seed = was;
  }
  function oak(far) {
    const W = new Build(), L = new Build(), lean = R(-0.25, 0.25), top = V(lean, 3.1, R(-0.2, 0.2)), mid = V(lean, 4.1, 0);
    W.tube([V(0, -0.25, 0), V(0, 0.12, 0), V(0.02, 0.5, 0), V(lean * 0.2, 1.2, 0.05), V(lean * 0.7, 2.1, 0), top], flare(0.34), far ? 7 : 14);
    clump(L, V(lean, 5.1, 0), 1.45, 75, 0.62, mid, 2.4, 5.8, far);
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + R(0, 0.4), d = R(1.25, 1.75), e = V(lean + Math.cos(a) * d, R(3.2, 4.4), Math.sin(a) * d), s = V(lean * 0.6, R(1.7, 2.7), 0);
      W.tube([s, s.clone().lerp(e, 0.5).add(V(0, 0.12, 0)), e], t => 0.13 * (1 - t * 0.75), far ? 4 : 7);
      clump(L, e, R(1.0, 1.3), 52, 0.56, mid, 2.4, 5.8, far);
    }
    return [W.geo(), L.geo()];
  }
  function birch(far) {
    const W = new Build(), L = new Build(), b = R(-0.4, 0.4), mid = V(b * 0.6, 4.6, 0), at = t => V(Math.sin(t * 2.4) * b, t * 6.6 - 0.2, Math.sin(t * 3) * 0.15);
    W.tube([0, 0.05, 0.12, 0.3, 0.5, 0.7, 0.85, 1].map(at), t => 0.17 * (1 - t * 0.85) * (1 + Math.exp(-t * 24) * 0.7), far ? 5 : 10, 0.5);
    for (let i = 0; i < 13; i++) {
      const t = 0.38 + i * 0.05, a = i * 2.4, d = 1.25 * Math.sin((t - 0.2) * 3.5) + 0.2, s = at(t), e = s.clone().add(V(Math.cos(a) * d, 0.35, Math.sin(a) * d));
      W.tube([s, e], q => 0.05 * (1 - q * 0.7), far ? 4 : 5); clump(L, e, 0.72, 25, 0.42, mid, 2.2, 6.6, far);
    }
    clump(L, at(1), 0.55, 24, 0.4, mid, 2.2, 6.6, far); return [W.geo(), L.geo()];
  }
  function pine(far) {
    const W = new Build(), L = new Build(), T = 8.2;
    W.tube([0, 0.02, 0.06, 0.3, 0.6, 1].map(t => V(Math.sin(t * 3) * 0.08, t * T - 0.2, 0)), t => 0.27 * (1 - t * 0.93) * (1 + Math.exp(-t * 26) * 0.7), 10);
    for (let k = 0; k < 25; k++) {
      const f = k / 24, y = mix(1.3, T - 0.3, f), len = mix(2.25, 0.42, f ** 0.85) * R(0.9, 1.08), n = Math.round(mix(9, 5, f));
      for (let i = 0; i < n; i++) {
        const a = i / n * 6.283 + k * 1.1 + R(-0.2, 0.2), droop = mix(0.38, -0.25, f) + R(-0.1, 0.1), dir = V(Math.cos(a) * Math.cos(droop), -Math.sin(droop), Math.sin(a) * Math.cos(droop)), l = len * R(0.72, 1.14), jy = R(-0.17, 0.17);
        for (const roll of [-0.45, 0.45]) {
          const side = V(-Math.sin(a), roll, Math.cos(a)).normalize(), o = V(0, y + jy, 0).addScaledVector(dir, l / 2), ao = mix(1.0, 1.5, f) * R(0.8, 1.2);
          L.card(o, side.multiplyScalar(l * 0.43), dir.clone().multiplyScalar(l / 2), V(Math.cos(a) * 0.75, 0.65, Math.sin(a) * 0.75).normalize(), [ao, ao, ao]);
        }
      }
    }
    return [W.geo(), L.geo()];
  }
  function leafMat(map, col) {
    const m = new THREE.MeshLambertMaterial({ map, color: col, vertexColors: true, alphaTest: 0.36, side: THREE.DoubleSide });
    m.onBeforeCompile = s => {
      s.uniforms.uT = time;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
       {float o=instanceMatrix[3].x*.7+instanceMatrix[3].z;float k=smoothstep(1.,6.,position.y);transformed.x+=k*(.07*sin(uT*1.1+o)+.025*sin(uT*3.7+position.y*3.+position.z*4.+o));transformed.z+=k*.03*sin(uT*2.9+position.x*4.+o);}`);
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);');
    };
    return m;
  }
  const bark = map => new THREE.MeshLambertMaterial({ map });
  const make = (fn, s) => [false, true].map(far => {
    seed = s; clumpNo = s;
    const [wood, leaf] = fn(far);
    leaf.computeBoundingBox();
    const b = leaf.boundingBox;
    return { wood, leaf, reach: Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z) - 0.35 };
  });
  const oakM = [bark(barkTex), leafMat(oakLeaf, 0xffffff)], birchM = [bark(birchTex), leafMat(birchLeaf, 0xffffff)], pineM = [bark(barkTex), leafMat(needle, 0xf4fff0)];
  const kinds = [
    { name: 'oak', lod: make(oak, 11), mats: oakM }, { name: 'oak', lod: make(oak, 57), mats: oakM },
    { name: 'birch', lod: make(birch, 23), mats: birchM }, { name: 'pine', lod: make(pine, 31), mats: pineM },
  ];

  return { trees: [], kinds, stones, pebbles, stone, stoneMat, hillMat: land(true), bankMat: land(false), ripTex, time, nature,
           hash, vnoise, fbm, ss, mix, clamp, ground: () => 0 };
})();
