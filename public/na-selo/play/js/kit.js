// kit.js — Materials, textures and shapes for everything the player handles
// Part of Na Selo. Files share one global scope and load in order (see index.html).
// Everything is drawn in code: there are no picture files. The models built from
// it are in models.js, and items.js decides when they are shown.
'use strict';

const KIT = (() => {
  // How finely curves are cut: 1 is far finer than a thing in the hand needs
  let fine = 0.5;
  // On the lower graphics levels a surface is one plain colour: no pictures to draw or to keep
  let flat = false;
  const cut = (n, least) => Math.max(Math.min(n, least), Math.round(n * fine));
  const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---------- noise: tiles over 0..1, so a surface can repeat without a join ----------
  function noise(u, v, px, py = px, s = 0) {
    const x = u * px, y = v * py, xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const X = i => ((i % px) + px) % px, Y = i => ((i % py) + py) % py, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return mix(mix(hash(X(xi), Y(yi), s), hash(X(xi + 1), Y(yi), s), sx), mix(hash(X(xi), Y(yi + 1), s), hash(X(xi + 1), Y(yi + 1), s), sx), sy);
  }
  const fbm = (u, v, p, s = 0, o = 4) => { let a = 0, k = 0.5, n = 0; for (let i = 0; i < o; i++) { a += noise(u, v, p << i, p << i, s + i) * k; n += k; k /= 2; } return a / n; };
  function cells(u, v, p, s = 0) {        // distance to the nearest and second nearest of scattered points
    const x = u * p, y = v * p, xi = Math.floor(x), yi = Math.floor(y); let a = 9, b = 9;
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) {
      const X = ((xi + i) % p + p) % p, Y = ((yi + j) % p + p) % p;
      const d = Math.hypot(xi + i + hash(X, Y, s) - x, yi + j + hash(X, Y, s + 9) - y);
      if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    return [a, b];
  }
  const noise3 = (x, y, z, s = 0) => (noise(x / 64 + 0.5, y / 64 + 0.5, 64, 64, s) + noise(y / 64 + 0.3, z / 64 + 0.5, 64, 64, s + 3) + noise(z / 64 + 0.7, x / 64 + 0.5, 64, 64, s + 6)) / 3 * 2 - 1;

  // ---------- surfaces: u runs along the grain. Each gives [brightness, height, roughness] ----------
  const SURF = {
    wood:    [0.34, 2.2, (u, v) => { const w = v * 7 + fbm(u, v, 2, 1) * 2.6, r = Math.abs(w % 1 - 0.5) * 2, f = noise(u, v, 5, 120, 4); return [0.66 + 0.24 * r + 0.14 * f, r * 0.35 + f * 0.5, 0.62 + 0.2 * f]; }],
    bark:    [0.4, 7, (u, v) => { const r = Math.abs(noise(u + fbm(u, v, 3, 2) * 0.12, v, 5, 22, 3) * 2 - 1), f = fbm(u, v, 16, 5); return [0.42 + 0.5 * r * (0.6 + f * 0.6), r + f * 0.35, 0.95]; }],
    steel:   [0.12, 0.12, (u, v) => { const b = noise(u, v, 4, 120, 1), s = fbm(u, v, 5, 7); return [0.95 + 0.05 * b, b * 0.5, 0.2 + 0.07 * b + 0.16 * step(0.4, 0.8, s)]; }],
    iron:    [0.25, 2.4, (u, v) => { const n = fbm(u, v, 14, 2), s = fbm(u, v, 4, 5); return [0.74 + 0.26 * n, n, 0.55 + 0.3 * s]; }],
    leather: [0.14, 2.6, (u, v) => { const [a, b] = cells(u, v, 18, 2), c = step(0, 0.35, b - a), w = fbm(u, v, 4, 8); return [0.7 + 0.16 * c + 0.18 * w, c * 0.7 + w * 0.3, 0.62 - 0.2 * c * w]; }],
    cloth:   [0.06, 2.8, (u, v) => { const n = 12, a = Math.sin(u * n * TAU), b = Math.sin(v * n * TAU), o = (Math.floor(u * n * 2) + Math.floor(v * n * 2)) % 2, h = o ? Math.abs(a) : Math.abs(b); return [0.76 + 0.24 * h, h, 0.92]; }],
    terry:   [0.09, 5, (u, v) => { const [a] = cells(u, v, 22, 4); return [0.62 + 0.42 * (1 - a), 1 - a, 1]; }],
    paper:   [0.3, 0.9, (u, v) => { const f = fbm(u, v, 24, 3), w = fbm(u, v, 3, 6); return [0.93 + 0.05 * f + 0.03 * w, f * 0.5 + w, 0.9]; }],
    kraft:   [0.34, 2.6, (u, v) => { const [a] = cells(u + fbm(u, v, 5, 8) * 0.12, v, 3, 3), f = fbm(u, v, 30, 1), w = Math.abs(fbm(u, v, 4, 6) * 2 - 1); return [0.86 + 0.1 * f - 0.05 * w, a * 0.45 + w * 0.8 + f * 0.05, 0.86]; }],
    stone:   [0.4, 2.4, (u, v) => { const f = fbm(u, v, 8, 3, 5), s = hash(Math.floor(u * 200), Math.floor(v * 200), 2), p = step(0.62, 0.72, fbm(u, v, 20, 8)); return [0.66 + 0.3 * f + 0.1 * (s - 0.5) - 0.1 * p, f - p * 0.12, 0.9]; }],
    ceramic: [0.3, 0.35, (u, v) => { const f = fbm(u, v, 8, 1), s = hash(Math.floor(u * 90), Math.floor(v * 90), 5) > 0.992 ? 1 : 0; return [0.97 + 0.03 * f - s * 0.22, f, 0.22 + 0.06 * f]; }],
    paint:   [0.3, 0.7, (u, v) => { const f = fbm(u, v, 18, 1), w = fbm(u, v, 4, 4); return [0.92 + 0.08 * w, f, 0.36 + 0.24 * w]; }],
    fruit:   [0.16, 0.5, (u, v) => { const f = fbm(u, v, 5, 1), s = step(0.03, 0.09, cells(u, v, 14, 6)[0]); return [0.84 + 0.14 * f + 0.07 * (1 - s), f, 0.28 + 0.14 * f]; }],
    crust:   [0.22, 4, (u, v) => { const f = fbm(u, v, 9, 2, 5), c = step(0.02, 0.12, cells(u, v, 9, 5)[1] - cells(u, v, 9, 5)[0]); return [0.68 + 0.36 * f - 0.1 * (1 - c), f + c * 0.25, 0.72]; }],
    crumb:   [0.13, 2.6, (u, v) => { const a = cells(u, v, 11, 3)[0], b = cells(u, v, 23, 7)[0], h = Math.min(step(0.1, 0.42, a), step(0.05, 0.4, b) * 0.4 + 0.6); return [0.9 + 0.1 * h, h, 0.95]; }],
    straw:   [0.2, 5, (u, v) => { const f = noise(u, v, 6, 80, 1), g = noise(u, v, 14, 46, 5); return [0.5 + 0.34 * f + 0.22 * g, f * 0.7 + g * 0.5, 0.92]; }],
    soil:    [0.5, 7, (u, v) => { const f = fbm(u, v, 7, 4, 5), a = cells(u, v, 16, 2)[0]; return [0.5 + 0.5 * f + 0.1 * (0.5 - a), f + (0.6 - a) * 0.4, 1]; }],
    fur:     [0.1, 1.8, (u, v) => { const f = noise(u + noise(u, v, 6, 6, 2) * 0.05, v, 9, 70, 1), g = fbm(u, v, 6, 5); return [0.68 + 0.26 * f + 0.12 * g, f, 0.95]; }],
    rubber:  [0.1, 1.6, (u, v) => { const n = fbm(u, v, 26, 2); return [0.88 + 0.12 * n, n, 0.78]; }],
    leaf:    [0.12, 2, (u, v) => { const m = Math.abs(v - 0.5), l = Math.abs(((u * 7 - m * 6) % 1 + 1) % 1 - 0.5) * 2, f = fbm(u, v, 8, 3); return [0.74 + 0.16 * f + 0.12 * step(0.75, 1, l), l * 0.4, 0.55]; }],
    fish:    [0.09, 2.4, (u, v) => { const r = Math.floor(v * 12), x = ((u * 9 + (r % 2) * 0.5) % 1) - 0.5, y = v * 12 % 1, d = Math.hypot(x, y - 0.1); return [0.7 + 0.3 * step(0.7, 0.3, d), 1 - d, 0.26]; }],
  };
  const canvas = (w, h = w) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  function texture(cv, srgb, wrap = true) {
    const t = new THREE.CanvasTexture(cv);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  }
  // colour, bumps and shine drawn from one function, so the three always agree
  function bake(w, h, fn, strength, tiles = true) {
    const c = canvas(w, h), n = canvas(w, h), r = canvas(w, h), H = new Float32Array(w * h);
    const cx = c.getContext('2d'), nx = n.getContext('2d'), rx = r.getContext('2d');
    const ci = cx.createImageData(w, h), ni = nx.createImageData(w, h), ri = rx.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const [col, height, rough] = fn((x + 0.5) / w, (y + 0.5) / h), i = (y * w + x) * 4, k = Array.isArray(col) ? col : [col, col, col];
      for (let j = 0; j < 3; j++) ci.data[i + j] = clamp(k[j]) * 255;
      ri.data[i] = 255; ri.data[i + 1] = clamp(rough) * 255; ri.data[i + 2] = 255;
      ci.data[i + 3] = ri.data[i + 3] = ni.data[i + 3] = 255;
      H[y * w + x] = height;
    }
    const at = (x, y) => H[(tiles ? (y + h) % h : clamp(y, 0, h - 1)) * w + (x + w) % w];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
      ni.data[i] = (dx / l * 0.5 + 0.5) * 255; ni.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; ni.data[i + 2] = (1 / l * 0.5 + 0.5) * 255;
    }
    cx.putImageData(ci, 0, 0); nx.putImageData(ni, 0, 0); rx.putImageData(ri, 0, 0);
    return { map: texture(c, true, tiles), normalMap: texture(n, false, tiles), roughnessMap: texture(r, false, tiles) };
  }
  const baked = {}, made = {};
  const shades = {};
  function shadeOf(k) {                   // how bright a surface is on the whole, from a few points of it
    if (shades[k] === undefined) {
      let t = 0;
      for (let i = 0; i < 144; i++) t += Math.pow(clamp(SURF[k][2]((i % 12 + 0.5) / 12, (Math.floor(i / 12) + 0.5) / 12)[0]), 2.2);
      shades[k] = t / 144;
    }
    return shades[k];
  }
  const surface = k => baked[k] || (baked[k] = bake(256, 256, SURF[k][2], SURF[k][1]));

  // M('wood', 0x8a5a30, { metal, rough, clear, side, emit, bump, alpha, sheen }) — one material per look, shared by every item
  function M(kind, color = 0xffffff, o = {}) {
    const key = (flat ? 'flat ' : '') + kind + color + JSON.stringify(o);
    if (made[key]) return made[key];
    if (flat) {
      const m = new THREE.MeshLambertMaterial({ color, side: o.side ? THREE.DoubleSide : THREE.FrontSide });
      if (kind !== 'plain') m.color.multiplyScalar(shadeOf(kind));
      if (o.emit) { m.emissive.set(o.emit); m.emissiveIntensity = o.glow ?? 1; }
      if (o.alpha) { m.transparent = true; m.opacity = o.alpha; m.depthWrite = !!o.solid; }
      if (o.vc) m.vertexColors = true;
      m.userData.tile = 0;
      return made[key] = m;
    }
    const metal = o.metal ?? (kind === 'steel' ? 0.88 : kind === 'iron' ? 0.75 : 0);
    const m = new (o.clear || o.sheen ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ color, metalness: metal, roughness: o.rough ?? 1, side: o.side ? THREE.DoubleSide : THREE.FrontSide });
    if (kind !== 'plain') Object.assign(m, surface(kind));
    m.normalScale.setScalar(o.bump ?? 1);
    if (metal > 0.3) m.envMapIntensity = 1.9;
    if (o.clear) { m.clearcoat = o.clear; m.clearcoatRoughness = o.clearRough ?? 0.15; }
    if (o.sheen) { m.sheen = o.sheen; m.sheenRoughness = 0.6; m.sheenColor.set(color).lerp(new THREE.Color(0xffffff), 0.4); }
    if (o.emit) { m.emissive.set(o.emit); m.emissiveIntensity = o.glow ?? 1; }
    if (o.alpha) { m.transparent = true; m.opacity = o.alpha; m.depthWrite = !!o.solid; }
    if (o.vc) m.vertexColors = true;
    m.userData.tile = kind === 'plain' ? 0 : (o.tile ?? 1) * SURF[kind][0];
    return made[key] = m;
  }
  const glass = (color, alpha = 0.35) => M('plain', color, { rough: 0.05, alpha, clear: 1, clearRough: 0.03, side: 1 });
  // A drawn label or picture, on the shape's own 0..1 coordinates
  function art(w, h, draw, o = {}) {
    const cv = canvas(w, h);
    draw(cv.getContext('2d'), w, h);
    const m = new THREE.MeshPhysicalMaterial({ map: texture(cv, true, false), roughness: o.rough ?? 0.8, metalness: o.metal ?? 0, side: o.side ? THREE.DoubleSide : THREE.FrontSide, transparent: !!o.cut, alphaTest: o.cut ? 0.4 : 0 });
    if (o.weave) { m.normalMap = surface(o.weave).normalMap.clone(); m.normalMap.repeat.set(o.rep ?? 6, (o.rep ?? 6) * h / w); }
    return m;
  }
  // A ball's skin, worked out for every direction from its middle
  function ballSkin(fn, strength, o = {}) {
    const m = new THREE.MeshPhysicalMaterial({ ...bake(o.size || 256, (o.size || 256) / 2, (u, v) => { const a = u * TAU, t = v * Math.PI, s = Math.sin(t); return fn(-Math.cos(a) * s, Math.cos(t), Math.sin(a) * s); }, strength, false), roughness: 1 });
    m.map.wrapS = m.normalMap.wrapS = m.roughnessMap.wrapS = THREE.RepeatWrapping;
    return m;
  }

  // ---------- shapes ----------
  function weld(geo) {                    // share the corners of touching faces, so the light runs smoothly over them
    const p = geo.attributes.position, idx = geo.index, seen = new Map(), P = [], I = [];
    const id = i => { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 1e5)).join(); if (!seen.has(k)) { seen.set(k, P.length / 3); P.push(p.getX(i), p.getY(i), p.getZ(i)); } return seen.get(k); };
    for (let i = 0, n = idx ? idx.count : p.count; i < n; i += 3) { const [a, b, c] = [0, 1, 2].map(j => id(idx ? idx.getX(i + j) : i + j)); if (a !== b && b !== c && c !== a) I.push(a, b, c); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    return g;
  }
  // move every point; fn(x, y, z) gives the new place
  function warp(geo, fn) {
    const g = geo.userData.welded ? geo : weld(geo), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, ...fn(p.getX(i), p.getY(i), p.getZ(i)));
    g.computeVertexNormals(); g.userData.welded = true;
    return g;
  }
  const rough = (geo, amp, freq, s = 0) => { const g = geo.userData.welded ? geo : weld(geo); g.userData.welded = true; const n = g.attributes.normal.clone(); let i = 0; return warp(g, (x, y, z) => { const k = amp * noise3(x * freq, y * freq, z * freq, s); const r = [x + n.getX(i) * k, y + n.getY(i) * k, z + n.getZ(i) * k]; i++; return r; }); };
  const blob = (r, d = 6) => weld(new THREE.IcosahedronGeometry(r, Math.max(fine < 0.3 ? 0 : Math.min(d, 1), Math.round(d * fine) - 1)));
  // a surface from two numbers, 0..1 each; `round` joins the second back on itself
  function surf(nu, nv, fn, round = false) {
    const few = fine < 0.4 ? 0.5 : 1;
    nu = cut(nu, 6 * few); nv = cut(nv, round ? 8 * (few + 1) / 2 : 4 * few);
    const P = [], I = [], w = nv + 1;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) P.push(...fn(i / nu, round && j === nv ? 0 : j / nv));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * w + j; I.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
    let g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    if (!round) { const U = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) U.push(j / nv, 1 - i / nu); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g; }
    g = weld(g);
    const p = g.attributes.position, x = g.index, a = new THREE.Vector3(), b = a.clone(), c = a.clone(); let vol = 0;
    for (let i = 0; i < x.count; i += 3) vol += a.fromBufferAttribute(p, x.getX(i)).dot(b.fromBufferAttribute(p, x.getX(i + 1)).cross(c.fromBufferAttribute(p, x.getX(i + 2))));
    if (vol < 0) { for (let i = 0; i < x.count; i += 3) { const t = x.getX(i); x.setX(i, x.getX(i + 1)); x.setX(i + 1, t); } g.computeVertexNormals(); }
    g.userData.welded = true;
    return g;
  }
  // a box with its edges softened: a hard edge catches no light and is what makes a model look like a toy
  function rbox(w, h, d, r = Math.min(w, h, d) * 0.12, k = 3) {       // k over 3 also cuts the flat faces up, ready to be bent
    if (Math.max(w, h, d) < (fine < 0.4 ? 0.13 : 0.03)) return new THREE.BoxGeometry(w, h, d);       // too small to see its edges
    const f = k > 3 ? k * 2 : 1; k = Math.min(k, fine > 0.8 ? 3 : Math.min(w, h, d) < 0.03 ? 1 : 2);
    const n = 2 * k + f, g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, N = g.attributes.normal, half = [w / 2, h / 2, d / 2], v = new THREE.Vector3();
    r = Math.min(r, ...half);
    for (let i = 0; i < p.count; i++) {
      const c = [p.getX(i), p.getY(i), p.getZ(i)], q = c.map(t => { const s = Math.round((t + 0.5) * n); return s <= k ? s / k - 1 : s >= k + f ? (s - k - f) / k : 0; });
      v.set(...q.map(t => Math.tan(t * Math.PI / 4))).normalize();
      N.setXYZ(i, v.x, v.y, v.z);
      p.setXYZ(i, ...[v.x, v.y, v.z].map((t, j) => clamp((Math.round((c[j] + 0.5) * n) - k) / f * 2 - 1, -1, 1) * (half[j] - r) + t * r));
    }
    return g;
  }
  // turned on a lathe from [radius, height] points
  const lathe = (pts, seg = 32, smooth = 0) => {
    let v = pts.map(([x, y]) => new THREE.Vector2(Math.max(x, 1e-4), y));
    if (smooth) v = new THREE.SplineCurve(v).getPoints(cut(pts.length * smooth, pts.length * 2)).map(q => q.setX(Math.max(q.x, 1e-4)));
    let out = 0; for (let i = 1; i < v.length; i++) out += (v[i].x + v[i - 1].x) ** 2 * (v[i].y - v[i - 1].y);
    return new THREE.LatheGeometry(out < 0 ? v.reverse() : v, cut(seg, 10));
  };
  // a rod with softened ends
  const rod = (r0, r1, h, seg = 20, b = Math.min(r0, r1, h) * 0.18) => lathe([[0, -h / 2], [r1 - b, -h / 2], [r1 - b * 0.3, -h / 2 + b * 0.3], [r1, -h / 2 + b], [r0, h / 2 - b], [r0 - b * 0.3, h / 2 - b * 0.3], [r0 - b, h / 2], [0, h / 2]], seg);
  const curve = (pts, closed) => new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed);
  const tube = (pts, r, seg = 40, closed = false, sides = 10) => new THREE.TubeGeometry(curve(pts, closed), cut(seg, Math.min(seg, 8)), r, cut(sides, r < 0.008 ? (fine < 0.4 ? 3 : 4) : 6), closed);
  const ring = (r, t, arc = TAU, sides = 10, seg = 40) => new THREE.TorusGeometry(r, t, cut(sides, t < 0.008 ? 4 : 6), cut(seg, 14), arc);
  const shape = (pts, holes = []) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(...p)))); return s; };
  const plate = (pts, depth, b = depth * 0.25, holes) => { const g = new THREE.ExtrudeGeometry(shape(pts, holes), { depth: depth - b * 2, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 8 }); g.translate(0, 0, b - depth / 2); return g; };
  const arc = (cx, cy, r, a0, a1, n = 16, ry = r) => Array.from({ length: n + 1 }, (_, i) => { const a = mix(a0, a1, i / n); return [cx + Math.cos(a) * r, cy + Math.sin(a) * ry]; });
  // hanging or fluttering cloth, w by h, pinned along its left edge or top
  const flag = (w, h, wave = 0.12, cut = null) => surf(14, 24, (u, v) => { const y = cut === 'v' ? (0.5 - u) * h * (1 - v) : (0.5 - u) * h, x = v * w * (cut === 'swallow' ? 1 - 0.22 * (1 - Math.abs(u - 0.5) * 2) * v : 1); return [x, y - v * v * h * 0.08, Math.sin(v * 7 + u * 1.4) * wave * w * v * 0.5]; });

  // colour that changes over the shape: fn(x, y, z, nx, ny, nz) gives a colour
  function paint(geo, fn) {
    const p = geo.attributes.position, n = geo.attributes.normal, C = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { c.set(fn(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i))); C.set([c.r, c.g, c.b], i * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
    return geo;
  }
  const shade = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(t));

  // lay the surface on at its real size, with the grain down the longest side
  function layUV(geo, tile) {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, U = new Float32Array(p.count * 2);
    g.computeBoundingBox();
    const s = g.boundingBox.getSize(new THREE.Vector3()).toArray(), a = new THREE.Vector3(), b = a.clone(), c = a.clone();
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
      const n = b.sub(a).cross(c.sub(a)).toArray().map(Math.abs), k = n[0] >= n[1] && n[0] >= n[2] ? 0 : n[1] >= n[2] ? 1 : 2;
      let [q, r] = [0, 1, 2].filter(j => j !== k);
      if (s[r] > s[q]) [q, r] = [r, q];
      for (let j = 0; j < 3; j++) { const v = [p.getX(i + j), p.getY(i + j), p.getZ(i + j)]; U[(i + j) * 2] = v[q] / tile + k * 0.31; U[(i + j) * 2 + 1] = v[r] / tile + k * 0.17; }
    }
    g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    return g;
  }
  function add(g, geo, m, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
    if (geo.attributes.color && !m.vertexColors) m = Object.assign(vc.get(m) || vc.set(m, m.clone()).get(m), { vertexColors: true, userData: m.userData });
    if (m.userData.tile) geo = layUV(geo, m.userData.tile);
    const o = new THREE.Mesh(geo, m);
    o.position.set(...p); o.rotation.set(...r);
    Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s);
    o.castShadow = !m.transparent || m.alphaTest > 0; o.receiveShadow = true;
    g.add(o);
    return o;
  }
  const vc = new Map();
  const group = (parent, p = [0, 0, 0], r = [0, 0, 0], s = 1) => { const g = new THREE.Group(); g.position.set(...p); g.rotation.set(...r); g.scale.setScalar(s); if (parent) parent.add(g); return g; };
  // a small sky for shiny things to reflect: bright above, warm sun on one side, grass below
  let skyMade = null;                              // one for everybody: it takes a quarter of a second to make
  function sky(renderer, bright = 0.62) {
    if (skyMade && bright === 0.62) return skyMade;
    const s = new THREE.Scene(), cv = canvas(512, 256), c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, 256);
    [[0, '#7fb2e6'], [0.42, '#dcecf8'], [0.5, '#f4efe2'], [0.52, '#7c8458'], [1, '#4d5638']].forEach(([a, k]) => g.addColorStop(a, k));
    c.fillStyle = g; c.fillRect(0, 0, 512, 256);
    c.fillStyle = 'rgba(255,255,255,.75)'; for (const [x, y, w, h] of [[60, 70, 60, 12], [230, 50, 80, 14], [400, 84, 70, 10], [310, 92, 40, 8]]) { c.beginPath(); c.ellipse(x, y, w, h, 0, 0, 7); c.fill(); }
    c.fillStyle = 'rgba(52,72,44,.9)'; for (let x = 0; x < 512; x += 22) { c.beginPath(); c.ellipse(x, 128, 17, 7 + (x * 7) % 13, 0, 0, 7); c.fill(); }
    s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({ map: texture(cv, true), color: new THREE.Color().setScalar(bright), side: THREE.BackSide })));
    const sun = new THREE.Mesh(new THREE.SphereGeometry(5, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.9, 0.7).multiplyScalar(26) }));
    sun.position.set(24, 34, 15); s.add(sun);
    const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0.02).texture;
    pm.dispose();
    if (bright === 0.62) skyMade = t;
    return t;
  }
  // the shapes used straight from three.js, cut the same way
  const shapes = { ...THREE,
    SphereGeometry: function (r, a = 32, b = 16, ...o) { return new THREE.SphereGeometry(r, cut(a, 10), cut(b, 7), ...o); },
    CylinderGeometry: function (a, b, h, n = 32, ...o) { return new THREE.CylinderGeometry(a, b, h, cut(n, 8), ...o); },
    CircleGeometry: function (r, n = 32, ...o) { return new THREE.CircleGeometry(r, cut(n, 14), ...o); },
  };
  return { shapes, set fine(v) { fine = v; }, set flat(v) { flat = v; }, TAU, clamp, mix, step, hash, rng, noise, fbm, cells, noise3, M, glass, art, ballSkin, weld, warp, rough, blob, surf, rbox, lathe, rod, curve, tube, ring, shape, plate, arc, flag, paint, shade, add, group, sky };
})();
