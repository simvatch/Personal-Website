// bridges.js — The road bridge, the footbridge, the ferry landings and the quay
// Part of Na Selo. Files share one global scope and load in order (see index.html).
//
// Only the look of them. What you can stand on and bump into is still laid out
// in river.js, ferry.js and sports.js, and this file keeps to those heights.
// It loads after streets.js because the road bridge borrows its paving.
'use strict';

const TIMBER = (() => {
  let seed = 90210;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const S = 256;
  // ---- weathered wood, the grain running left to right and joining at the edges ----
  function grain() {
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const c = cv.getContext('2d');
    c.fillStyle = '#a58d6d'; c.fillRect(0, 0, S, S);
    for (let i = 0; i < 330; i++) {
      const y0 = rnd() * S, a = rnd() * 5, k = 1 + Math.floor(rnd() * 3), f = rnd() * 6.283, dark = rnd() < 0.62;
      c.strokeStyle = dark ? `rgba(58,42,28,${0.08 + rnd() * 0.24})` : `rgba(226,208,176,${0.06 + rnd() * 0.18})`;
      c.lineWidth = 0.5 + rnd() * (dark ? 1.5 : 2.4);
      for (const off of [-S, 0, S]) {
        c.beginPath();
        for (let x = 0; x <= S; x += 8) c.lineTo(x, y0 + off + a * Math.sin(x / S * 6.283 * k + f));
        c.stroke();
      }
    }
    for (let i = 0; i < 7; i++) {                // long splits, kept off the seams
      const x = 20 + rnd() * 120, y = 10 + rnd() * (S - 20), l = 30 + rnd() * 70;
      c.strokeStyle = 'rgba(28,19,12,.7)'; c.lineWidth = 0.8 + rnd();
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y + rnd() * 4 - 2, x + l, y); c.stroke();
    }
    for (let i = 0; i < 5; i++) {                // knots
      const x = 20 + rnd() * (S - 40), y = 14 + rnd() * (S - 28);
      for (let r = 6; r > 0; r -= 1.5) { c.strokeStyle = `rgba(48,32,20,${0.5 - r * 0.05})`; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, r * 1.7, r * 0.8, 0, 0, 7); c.stroke(); }
    }
    const src = c.getImageData(0, 0, S, S).data, n = document.createElement('canvas');
    n.width = n.height = S;
    const d = n.getContext('2d'), im = d.createImageData(S, S), M = S - 1;
    const h = (x, y) => src[((y & M) * S + (x & M)) * 4] / 255;
    for (let y = 0, o = 0; y < S; y++) for (let x = 0; x < S; x++, o += 4) {
      const dx = (h(x - 1, y) - h(x + 1, y)) * 1.6, dy = (h(x, y + 1) - h(x, y - 1)) * 1.6, l = Math.hypot(dx, dy, 1);
      im.data[o] = (dx / l * 0.5 + 0.5) * 255; im.data[o + 1] = (dy / l * 0.5 + 0.5) * 255; im.data[o + 2] = (0.5 / l + 0.5) * 255; im.data[o + 3] = 255;
    }
    d.putImageData(im, 0, 0);
    const wrap = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
    const map = wrap(new THREE.CanvasTexture(cv));
    map.colorSpace = THREE.SRGBColorSpace;
    return { map, normalMap: wrap(new THREE.CanvasTexture(n)) };
  }
  const wood = new THREE.MeshLambertMaterial({ ...grain(), vertexColors: true });

  // Everything made of wood in one structure goes into a single mesh
  function frame() {
    const P = [], N = [], U = [], C = [], I = [];
    const e = new THREE.Euler(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    // `tint` is the colour of the piece; what stands in the water goes dark and green
    function put(geo, x, y, z, rx, ry, rz, tint, uv, wet) {
      m.compose(v.set(x, y, z).clone(), q.setFromEuler(e.set(rx, ry, rz)), one);
      const base = P.length / 3, p = geo.attributes.position, n = geo.attributes.normal, t = 0.86 + rnd() * 0.26, ou = rnd(), ov = rnd();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        const [a, b] = uv(v, n, i);
        U.push(a + ou, b + ov);
        v.applyMatrix4(m);
        P.push(v.x, v.y, v.z);
        const s = wet ? Math.min(1, Math.max(0, (0.12 - v.y) / 0.3)) : 0;
        C.push(tint[0] * t * (1 - s * 0.62), tint[1] * t * (1 - s * 0.5), tint[2] * t * (1 - s * 0.62));
        v.fromBufferAttribute(n, i).applyQuaternion(q);
        N.push(v.x, v.y, v.z);
      }
      for (const i of geo.index.array) I.push(base + i);
      geo.dispose();
    }
    return {
      box(w, h, d, x, y, z, tint, rx = 0, ry = 0, rz = 0) {
        const long = w >= h && w >= d ? 'x' : h >= d ? 'y' : 'z';
        put(new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz, tint, (v, n, i) => {
          const face = Math.abs(n.getX(i)) > 0.5 ? 'x' : Math.abs(n.getY(i)) > 0.5 ? 'y' : 'z';
          const [a, b] = ['x', 'y', 'z'].filter(k => k !== face);
          const u = b === long ? b : a, w2 = u === a ? b : a;      // the grain runs the long way
          return [v[u] / 1.5, v[w2] / 0.6];
        }, false);
      },
      // a round pile from y0 up to y1
      pile(r, y0, y1, x, z, tint) {
        put(new THREE.CylinderGeometry(r * 0.94, r * 1.06, y1 - y0, 10, 6), x, (y0 + y1) / 2, z, 0, rnd() * 6, 0, tint,
          (v) => [v.y / 1.5, Math.atan2(v.z, v.x) / 6.283], true);
      },
      // a straight piece of timber between two points
      beam(a, b, w, h, tint) {
        const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], flat = Math.hypot(dx, dz);
        e.order = 'YXZ';
        this.box(w, h, Math.hypot(flat, dy), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, tint, -Math.atan2(dy, flat), Math.atan2(dx, dz), 0);
        e.order = 'XYZ';
      },
      mesh() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
        g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
        g.setIndex(I);
        const o = new THREE.Mesh(g, wood);
        o.castShadow = o.receiveShadow = true;
        return o;
      },
    };
  }
  const ropeM = new THREE.MeshLambertMaterial({ color: 0xb9a176 }), ironM = new THREE.MeshLambertMaterial({ color: 0x3b3d40 });
  function rope(parent, a, b, sag, r = 0.028) {
    const pts = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t)); }
    const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, r, 5), ropeM);
    o.castShadow = true;
    parent.add(o);
  }
  // a rope wound round the top of a post
  function coil(parent, x, y, z, r) {
    for (let i = 0; i < 3; i++) {
      const o = new THREE.Mesh(new THREE.TorusGeometry(r, 0.03, 5, 12), ropeM);
      o.rotation.x = Math.PI / 2;
      o.position.set(x, y + i * 0.055, z);
      parent.add(o);
    }
  }
  function cleat(parent, x, y, z) {
    fbox(parent, 0.07, 0.07, 0.07, ironM, x, y + 0.035, z);
    fbox(parent, 0.07, 0.05, 0.32, ironM, x, y + 0.09, z);
  }
  return { frame, rope, coil, cleat, rnd, board: [1, 1, 1], post: [0.66, 0.6, 0.54], rail: [0.84, 0.78, 0.7] };
})();

// ---------- the road bridge: the road runs straight over, with a footway each side ----------
{
  const c = RIVER.crossings[0], { paveM, kerbM } = STREET, L = 6.4;
  const flat = (x0, x1, z0, z1, y, m, size) => {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0), u = g.attributes.uv, p = g.attributes.position;
    for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + (x0 + x1) / 2) / size, (p.getY(i) - (z0 + z1) / 2) / size);
    const o = new THREE.Mesh(g, m);
    o.rotation.x = -Math.PI / 2;
    o.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
    o.receiveShadow = true;
    scene.add(o);
  };
  for (const s of [-1, 1]) {
    const at = z => c.z + s * z, span = (a, b) => [Math.min(at(a), at(b)), Math.max(at(a), at(b))];
    flat(c.x - L, c.x + L, ...span(3.2, 3.86), STREET.TOP, paveM, paveM.userData.size);
    const kerb = new THREE.Mesh(new THREE.BoxGeometry(L * 2, 0.145, 0.2), kerbM), u = kerb.geometry.attributes.uv;
    for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * L * 2 / 0.9);
    kerb.position.set(c.x, 0.0725, at(3.1));
    kerb.castShadow = kerb.receiveShadow = true;
    scene.add(kerb);
    const stone = (w, h, d, x, y, z) => fbox(scene, w, h, d, NATURE.stoneMat, x, y, z);
    stone(11, 0.2, 0.75, c.x, 0.035, at(4.2));           // the ledge the wall stands on, just proud of the footway
    stone(11, 0.72, 0.42, c.x, 0.46, at(4.1));           // the wall
    for (let i = 0; i < 8; i++)                          // coping stones, no two quite level
      stone(1.33, 0.13, 0.58, c.x - 4.81 + i * 1.374, 0.875 + (i * 7 % 3) * 0.006, at(4.1));
    for (const e of [-1, 1]) {                           // a pillar at each end
      stone(0.72, 1.2, 0.72, c.x + e * 5.5, 0.55, at(4.12));
      stone(0.86, 0.14, 0.86, c.x + e * 5.5, 1.21, at(4.12));
    }
  }
}

// ---------- the footbridge: a timber span between two stone stairs ----------
{
  const T = TIMBER, f = T.frame(), half = FOOT.span / 2, W = FOOT.width, top = FOOT.top;
  const n = Math.round(FOOT.span / 0.26);
  for (let i = 0; i < n; i++)
    f.box(FOOT.span / n - 0.018, 0.07, W + (i * 5 % 3) * 0.03, -half + (i + 0.5) * FOOT.span / n, top - 0.035, 0, T.board);
  for (const z of [-1.7, 0, 1.7]) f.box(FOOT.span, 0.2, 0.2, 0, top - 0.17, z, T.post);      // kept up out of the launches' way
  for (const sx of [-3.85, 3.85]) {
    for (const z of [-1.7, 1.7]) {
      f.pile(0.15, 0.1, top - 0.27, sx, z, T.post);
      f.beam([sx, top - 1.15, z], [sx + Math.sign(sx) * -0.95, top - 0.27, z], 0.13, 0.13, T.post);
      f.beam([sx, top - 1.15, z], [sx + Math.sign(sx) * 0.95, top - 0.27, z], 0.13, 0.13, T.post);
    }
    f.box(0.22, 0.2, W, sx, top - 0.37, 0, T.post);
    f.beam([sx + 0.1, 0.9, -1.7], [sx + 0.1, top - 0.55, 1.7], 0.07, 0.16, T.rail);
    f.beam([sx - 0.1, 0.9, 1.7], [sx - 0.1, top - 0.55, -1.7], 0.07, 0.16, T.rail);
  }
  const stair = i => top - (i + 1) * FOOT.rise;
  for (const dir of [-1, 1]) for (let i = 0; i < FOOT.steps - 1; i++) {
    const x = dir * (half + (i + 0.5) * FOOT.tread), h = stair(i);
    fbox(footbridge, FOOT.tread, h + 0.24, W - 0.1, NATURE.stoneMat, x, (h - 0.09) / 2 - 0.12, 0);
    for (const s of [-1, 1]) f.box(FOOT.tread / 2 - 0.015, 0.09, W + 0.06, x + s * FOOT.tread / 4, h - 0.045, 0, T.board);
  }
  // handrails: level over the span, sloping with the stairs
  const slope = FOOT.rise / FOOT.tread, end = half + (FOOT.steps - 1.4) * FOOT.tread;
  for (const z of [-2.1, 2.1]) {
    for (const [y, w, h] of [[1.05, 0.15, 0.09], [0.55, 0.06, 0.12]]) {
      f.box(FOOT.span, h, w, 0, top + y, z, T.rail);
      for (const dir of [-1, 1]) f.beam([dir * half, top + y, z], [dir * end, top + y - (end - half) * slope, z], w, h, T.rail);
    }
    for (let i = 0; i <= 8; i++) f.box(0.13, 1.12, 0.13, -half + i * FOOT.span / 8, top + 0.5, z, T.post);
    for (const dir of [-1, 1]) for (let i = 1; i < FOOT.steps - 1; i += 2) {
      const x = half + (i + 0.5) * FOOT.tread, y1 = top + 1.05 - (x - half) * slope, y0 = stair(i) - 0.05;
      f.box(0.13, y1 - y0, 0.13, dir * x, (y0 + y1) / 2, z, T.post);
    }
  }
  footbridge.add(f.mesh());
}

// ---------- the ferry landings ----------
for (const st of FERRY.stops) {
  const T = TIMBER, g = new THREE.Group(), f = T.frame(), p = riverAt(Math.min(st.d, FERRY.length - 0.01));
  for (let i = 0; i < 13; i++) f.box(3.0 + (i * 7 % 4) * 0.03, 0.06, 0.247, 0, 0.37, -1.57 + i * 0.262, T.board);
  for (const x of [-1.2, 0, 1.2]) f.box(0.14, 0.16, 3.4, x, 0.26, 0, T.post);
  for (const x of [-1.36, 1.36]) {
    for (const z of [-1.5, 1.5]) f.pile(0.13, -0.75, 1.22, x, z, T.post);
    f.box(0.12, 0.8, 0.12, x, 0.72, 0, T.post);
    f.box(0.14, 0.08, 3.3, x, 1.08, 0, T.rail);
    f.box(0.06, 0.1, 3.1, x, 0.74, 0, T.rail);
    f.beam([x, -0.4, -1.45], [x, 0.24, 1.45], 0.06, 0.13, T.post);
  }
  f.box(0.14, 2.7, 0.14, 0, 1.25, -1.5, T.post);
  for (const x of [-1.36, 1.36]) T.coil(g, x, 1.13, 1.5, 0.15);
  T.cleat(g, -1.0, 0.4, 0.9); T.cleat(g, 1.0, 0.4, 0.9);
  // read from the boat and from the bank, with the post between the two faces
  const sign = bothSides(makeSign(st.name.toUpperCase()), 0.2);
  f.box(1.584, 0.297, 0.18, 0, 2.25, -1.5, T.post);
  sign.scale.set(0.66, 0.66, 1);
  sign.position.set(0, 2.25, -1.5);
  g.add(sign, f.mesh());
  g.position.set(st.jx, 0, st.jz);
  g.rotation.y = Math.atan2(p.dx, p.dz);
  scene.add(g);
}

// ---------- the quay on the rowing lake ----------
{
  const T = TIMBER, q = new THREE.Group(), f = T.frame(), top = 0.725;
  for (let i = 0; i < 54; i++) f.box(0.244, 0.07, 4 + (i * 5 % 4) * 0.025, -6.87 + i * 0.2593, top - 0.035, 0, T.board);
  for (const z of [-1.6, 0, 1.6]) f.box(13.9, 0.2, 0.16, 0, top - 0.17, z, T.post);
  for (const x of [-6, -2, 2, 6]) {
    for (const z of [-1.75, 1.75]) f.pile(0.16, -0.8, z < 0 ? 1.42 : top - 0.05, x, z, T.post);
    f.box(0.14, 0.16, 3.7, x, top - 0.34, 0, T.post);
    f.beam([x + 0.1, -0.4, -1.6], [x + 0.1, 0.4, 1.6], 0.06, 0.13, T.rail);
    T.coil(q, x, 1.08, -1.75, 0.18);
  }
  for (const x of [-4, 0, 4]) f.box(0.12, 0.75, 0.1, x, 0.32, -2.06, T.post);         // fenders for the boats
  for (const x of [-6, 2]) T.rope(q, [x, 1.2, -1.75], [x + 4, 1.2, -1.75], 0.28);     // the gap is where you step into the boat
  for (const x of [-1, 1]) T.cleat(q, x, top, -1.72);
  q.add(f.mesh());
  q.position.set(LAKE.x, 0, LAKE.z + LAKE.hd - 1);
  scene.add(q);
  // one long step up from the bank, the whole way along: without it you walk in under the deck
  const s = T.frame(), sx = 7.7, sz = LAKE.z + LAKE.hd + 1.28;
  for (let i = 0; i < 6; i++) for (const z of [-0.13, 0.13]) s.box(sx / 3 - 0.02, 0.07, 0.25, -sx + (i + 0.5) * sx / 3, 0.325, z, T.board);
  for (let i = 0; i <= 6; i++) s.box(0.16, 0.5, 0.42, -sx + 0.1 + i * (sx - 0.1) / 3, 0.04, 0, T.post);
  const step = s.mesh();
  step.userData.nature = true;          // low enough that horses may ignore it
  step.position.set(LAKE.x, 0, sz);
  scene.add(step);
  addPlatform(LAKE.x, sz, sx, 0.3, 0.36);
}
