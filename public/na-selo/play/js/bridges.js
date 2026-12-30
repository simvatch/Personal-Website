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
  const S = 512;
  // ---- weathered wood, the grain running left to right and joining at the edges ----
  function grain() {
    const cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const c = cv.getContext('2d', { willReadFrequently: true });
    c.fillStyle = '#a89070'; c.fillRect(0, 0, S, S);
    const streak = (style, width, y0, a, k, f) => {
      c.strokeStyle = style; c.lineWidth = width;
      for (const off of [-S, 0, S]) {
        c.beginPath();
        for (let x = 0; x <= S; x += 8) c.lineTo(x, y0 + off + a * Math.sin(x / S * 6.283 * k + f));
        c.stroke();
      }
    };
    for (let i = 0; i < 26; i++)                 // broad bands: silvered by the sun, or still brown
      streak(rnd() < 0.5 ? `rgba(176,170,156,${0.05 + rnd() * 0.12})` : `rgba(112,78,48,${0.05 + rnd() * 0.12})`, 14 + rnd() * 34, rnd() * S, rnd() * 9, 1, rnd() * 6.283);
    for (let i = 0; i < 620; i++) {              // the grain itself
      const dark = rnd() < 0.62;
      streak(dark ? `rgba(58,42,28,${0.08 + rnd() * 0.24})` : `rgba(230,214,184,${0.06 + rnd() * 0.17})`, 0.6 + rnd() * (dark ? 1.9 : 3), rnd() * S, rnd() * 9, 1 + Math.floor(rnd() * 3), rnd() * 6.283);
    }
    c.lineWidth = 1;
    for (let i = 0; i < 1500; i++) {             // pores
      const x = rnd() * (S - 24), y = rnd() * S;
      c.strokeStyle = `rgba(44,30,20,${0.1 + rnd() * 0.3})`;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 4 + rnd() * 18, y); c.stroke();
    }
    for (let i = 0; i < 12; i++) {               // long splits, kept off the seams
      const x = 30 + rnd() * 250, y = 16 + rnd() * (S - 32), l = 50 + rnd() * 150;
      c.strokeStyle = 'rgba(26,17,11,.75)'; c.lineWidth = 1 + rnd() * 1.8;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y + rnd() * 6 - 3, x + l, y); c.stroke();
    }
    for (let i = 0; i < 6; i++) {                // knots, the grain parting round them
      const x = 40 + rnd() * (S - 80), y = 28 + rnd() * (S - 56);
      for (let r = 13; r > 0; r -= 1.6) { c.strokeStyle = `rgba(48,31,19,${0.6 - r * 0.035})`; c.lineWidth = 1.3; c.beginPath(); c.ellipse(x, y, r * 1.8, r * 0.8, 0, 0, 7); c.stroke(); }
    }
    const src = c.getImageData(0, 0, S, S).data, n = document.createElement('canvas');
    n.width = n.height = S;
    const d = n.getContext('2d'), im = d.createImageData(S, S), M = S - 1;
    const h = (x, y) => src[((y & M) * S + (x & M)) * 4] / 255;
    for (let y = 0, o = 0; y < S; y++) for (let x = 0; x < S; x++, o += 4) {
      const dx = (h(x - 1, y) - h(x + 1, y)) * 2.4, dy = (h(x, y + 1) - h(x, y - 1)) * 2.4, l = Math.hypot(dx, dy, 1);
      im.data[o] = (dx / l * 0.5 + 0.5) * 255; im.data[o + 1] = (dy / l * 0.5 + 0.5) * 255; im.data[o + 2] = (0.5 / l + 0.5) * 255; im.data[o + 3] = 255;
    }
    d.putImageData(im, 0, 0);
    const wrap = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
    const map = wrap(new THREE.CanvasTexture(cv));
    map.colorSpace = THREE.SRGBColorSpace;
    return { map, normalMap: wrap(new THREE.CanvasTexture(n)) };
  }
  const wood = new THREE.MeshPhongMaterial({ ...grain(), vertexColors: true, specular: 0x4a4a46, shininess: 26 });
  // What stands in the water is dark, wet and green up to an uneven line
  wood.customProgramCacheKey = () => 'timber';
  wood.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vStand;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvStand = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vStand;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float patchy = texture2D(map, vec2(vStand.x + vStand.z, vStand.y * 0.4) * 0.9).r;
        float line = vStand.y - (patchy - 0.4) * 0.5;
        float wet = 1.0 - smoothstep(0.02, 0.2, line), weed = (1.0 - smoothstep(-0.12, 0.08, line)) * 0.75;
        diffuseColor.rgb *= 1.0 - wet * 0.5;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.085, 0.03) * (0.5 + patchy), weed);`)
      .replace('#include <specularmap_fragment>', 'float specularStrength = 0.16 + wet * 0.9;');
  };

  // Everything made of wood in one structure goes into a single mesh.
  // under: the height of the deck, which keeps the light off what is beneath it
  function frame(under = -9) {
    const P = [], N = [], U = [], C = [], I = [];
    const e = new THREE.Euler(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    // `tint` is the colour of the piece
    function put(geo, x, y, z, rx, ry, rz, tint, uv) {
      m.compose(v.set(x, y, z).clone(), q.setFromEuler(e.set(rx, ry, rz)), one);
      const base = P.length / 3, p = geo.attributes.position, n = geo.attributes.normal, t = 0.86 + rnd() * 0.26, ou = rnd(), ov = rnd();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        const [a, b] = uv(v, n, i);
        U.push(a + ou, b + ov);
        v.applyMatrix4(m);
        P.push(v.x, v.y, v.z);
        const low = v.y < under - 0.08 ? 0.66 : 1;
        const py = v.y;
        v.fromBufferAttribute(n, i).applyQuaternion(q);
        N.push(v.x, v.y, v.z);
        const s = t * low * (v.y < -0.6 && py < under ? 0.7 : 1);
        C.push(tint[0] * s, tint[1] * s, tint[2] * s);
      }
      for (const i of geo.index.array) I.push(base + i);
      geo.dispose();
    }
    return {
      box(w, h, d, x, y, z, tint, rx = 0, ry = 0, rz = 0) {
        const long = w >= h && w >= d ? 'x' : h >= d ? 'y' : 'z';
        put(HOMES.softBox(w, h, d, Math.min(0.014, Math.min(w, h, d) * 0.2)), x, y, z, rx, ry, rz, tint, (v, n, i) => {
          const face = Math.abs(n.getX(i)) > 0.5 ? 'x' : Math.abs(n.getY(i)) > 0.5 ? 'y' : 'z';
          const [a, b] = ['x', 'y', 'z'].filter(k => k !== face);
          const u = b === long ? b : a, w2 = u === a ? b : a;      // the grain runs the long way
          return [v[u] / 1.5, v[w2] / 0.6];
        });
      },
      // a round pile from y0 up to y1, its top edge worn off
      pile(r, y0, y1, x, z, tint) {
        const h = y1 - y0, side = [[1.06, 0], [1.03, h * 0.33], [0.98, h * 0.66], [0.95, h - 0.035]], top = [[0.95, h - 0.035], [0.8, h], [0.45, h + 0.004], [0, h + 0.004]];
        for (const [line, cap] of [[side, false], [top, true]]) {
          const g = new THREE.LatheGeometry(line.map(([a, b]) => new THREE.Vector2(a * r, b)), 14), u = g.attributes.uv;
          // up the side the grain runs upwards; on the cut end it goes round in rings
          put(g, x, y0, z, 0, 0, 0, cap ? tint.map(c => c * 1.12) : tint,
            (v, n, i) => cap ? [u.getX(i), Math.hypot(v.x, v.z) / 0.35] : [v.y / 1.5, u.getX(i) * Math.max(1, Math.round(r * 10.5))]);
        }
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
  // ---- rope: three strands twisted together ----
  const ropeM = (() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const c = cv.getContext('2d');
    c.fillStyle = '#c2a878'; c.fillRect(0, 0, 64, 64);
    for (let k = -2; k < 5; k++) for (let i = 0; i < 9; i++) {      // each strand shaded across, dark where they meet
      const e = Math.abs(i - 4) / 4;
      c.strokeStyle = `rgba(${e > 0.7 ? '62,44,24' : '236,214,166'},${e > 0.7 ? 0.75 : 0.3 * (1 - e)})`;
      c.lineWidth = 4;
      c.beginPath(); c.moveTo(k * 32 + i * 3.55, -2); c.lineTo(k * 32 + i * 3.55 + 33, 66); c.stroke();
    }
    const map = new THREE.CanvasTexture(cv);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return new THREE.MeshLambertMaterial({ map });
  })();
  // All the rope of one structure, in one mesh
  function ropes() {
    const P = [], N = [], U = [], I = [], v = new THREE.Vector3();
    const put = (geo, long, r, m) => {
      const base = P.length / 3, p = geo.attributes.position, n = geo.attributes.normal, u = geo.attributes.uv, reps = Math.max(1, Math.round(long / (r * 5)));
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m); P.push(v.x, v.y, v.z);
        v.fromBufferAttribute(n, i); if (m) v.transformDirection(m); N.push(v.x, v.y, v.z);
        U.push(u.getX(i) * reps, u.getY(i));
      }
      for (const i of geo.index.array) I.push(base + i);
      geo.dispose();
    };
    const line = (pts, r = 0.028) => {
      const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
      put(new THREE.TubeGeometry(c, pts.length * 3, r, 7), c.getLength(), r);
    };
    return {
      line,
      hang(a, b, sag) {
        line(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; }));
      },
      // wound round the top of a post, the loose end hanging down
      coil(x, y, z, r, turn = 0) {
        const pts = [];
        for (let i = 0; i <= 42; i++) { const a = turn + i / 12 * 6.283; pts.push([x + Math.cos(a) * r, y + i / 42 * 0.2, z + Math.sin(a) * r]); }
        line(pts);
        const c = Math.cos(turn), s = Math.sin(turn);
        line([[x + c * r, y, z + s * r], [x + c * (r + 0.02), y - 0.12, z + s * (r + 0.02)], [x + c * (r + 0.01), y - 0.3, z + s * (r + 0.01)]], 0.026);
      },
      // left in a flat coil on the boards
      heap(x, y, z, r) {
        const pts = [];
        for (let i = 0; i <= 60; i++) { const a = i / 12 * 6.283, q = r * (1 - i / 60 * 0.72); pts.push([x + Math.cos(a) * q, y + 0.028 + (i > 48 ? 0.02 : 0), z + Math.sin(a) * q]); }
        line(pts);
      },
      mesh() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
        g.setIndex(I);
        const o = new THREE.Mesh(g, ropeM);
        o.castShadow = o.receiveShadow = true;
        o.userData.nature = true;                // nothing a horse or the grass need mind
        return o;
      },
    };
  }
  return { frame, ropes, rnd, board: [1, 1, 1], post: [0.66, 0.6, 0.54], rail: [0.84, 0.78, 0.7] };
})();

// ---------- the fittings of the piers, made with the houses' kit ----------
const FITTINGS = (() => {
  const { M, C, B, Cy, Sp, To, add, grp, metal } = HOMES, PI = Math.PI;
  const iron = metal(0x2f3234, 0.5), zinc = metal(0x9aa2a6, 0.35), rubber = C(0x1c1d1e, 0.6), flame = C(0xffc878, 0.6, { night: 1 });
  const white = M('paint', 0xf2ede0), red = M('paint', 0xc4382c), nail = C(0x33291f, 0.7);
  const nailG = new THREE.CircleGeometry(0.011, 6);
  return {
    iron,
    nail: (g, x, y, z) => add(g, nailG, nail, x, y, z, 0, -PI / 2),
    cleat(g, x, y, z) {
      const o = grp(g, x, y, z);
      B(o, 0.09, 0.025, 0.24, iron, 0, 0.0125, 0);
      for (const s of [-1, 1]) Cy(o, 0.02, 0.028, 0.07, iron, 0, 0.055, s * 0.055);
      Cy(o, 0.022, 0.022, 0.26, iron, 0, 0.1, 0, PI / 2);
      for (const s of [-1, 1]) Sp(o, 0.024, iron, 0, 0.1, s * 0.13);
    },
    // an iron hoop round a pile, to stop it splitting
    hoop: (g, x, y, z, r) => add(g, new THREE.CylinderGeometry(r, r, 0.055, 14, 1), iron, x, y, z),
    bolt: (g, x, y, z, side) => Cy(g, 0.026, 0.026, 0.03, iron, x, y, z, 0, side * PI / 2),
    // the lamp's foot is at y; it is 0.5 high
    lantern(g, x, y, z) {
      const o = grp(g, x, y, z);
      B(o, 0.2, 0.03, 0.2, iron, 0, 0.015, 0);
      B(o, 0.13, 0.24, 0.13, flame, 0, 0.15, 0);
      for (const a of [-1, 1]) for (const b of [-1, 1]) B(o, 0.02, 0.26, 0.02, iron, a * 0.08, 0.15, b * 0.08);
      B(o, 0.2, 0.025, 0.2, iron, 0, 0.285, 0);
      add(o, new THREE.ConeGeometry(0.17, 0.13, 4), iron, 0, 0.36, 0, PI / 4);
      Sp(o, 0.028, iron, 0, 0.435, 0);
      To(o, 0.035, 0.008, iron, 0, 0.48, 0);
    },
    lifebuoy(g, x, y, z) {
      const o = grp(g, x, y, z);
      To(o, 0.25, 0.062, white, 0, 0, 0);
      for (let i = 0; i < 4; i++) To(o, 0.25, 0.066, red, 0, 0, 0, 0, 0, 0.62).rotation.z = i * PI / 2 + 0.47;
      B(o, 0.05, 0.05, 0.12, iron, 0, 0.21, -0.03);
    },
    tyre(g, x, y, z) { To(g, 0.2, 0.085, rubber, x, y, z); },
    // up out of the water at the end of a deck
    ladder(g, x, y0, y1, z) {
      for (const s of [-1, 1]) {
        Cy(g, 0.022, 0.022, y1 - y0, zinc, x, (y0 + y1) / 2, z + s * 0.22);
        Cy(g, 0.022, 0.022, 0.3, zinc, x - 0.15, y1, z + s * 0.22, 0, PI / 2);
        Cy(g, 0.022, 0.022, y1 - 0.72, zinc, x - 0.3, (y1 + 0.72) / 2, z + s * 0.22);
        Sp(g, 0.024, zinc, x, y1, z + s * 0.22);
        Sp(g, 0.024, zinc, x - 0.3, y1, z + s * 0.22);
      }
      for (let y = y0 + 0.15; y < 0.75; y += 0.27) Cy(g, 0.016, 0.016, 0.44, zinc, x, y, z, PI / 2);
    },
    mesh: g => HOMES.meshOf([HOMES.bake(g)]),
    // a painted board, in the colours of the launches
    sign(text, w, h, gap) {
      const cv = document.createElement('canvas'), W = cv.width = 1024, H = cv.height = Math.round(1024 * h / w), c = cv.getContext('2d'), rnd = TIMBER.rnd;
      c.fillStyle = '#17506f'; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 150; i++) {            // brush strokes, along the board
        c.strokeStyle = rnd() < 0.5 ? `rgba(8,30,44,${rnd() * 0.22})` : `rgba(150,196,214,${rnd() * 0.12})`;
        c.lineWidth = 1 + rnd() * 3;
        const y = rnd() * H, x = rnd() * W;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + 100 + rnd() * 500, y + rnd() * 3 - 1.5); c.stroke();
      }
      c.strokeStyle = '#f08a3c'; c.lineWidth = 7; c.strokeRect(17, 17, W - 34, H - 34);
      c.strokeStyle = 'rgba(243,230,196,.8)'; c.lineWidth = 2.5; c.strokeRect(29, 29, W - 58, H - 58);
      c.font = `bold ${Math.round(H * 0.5)}px Georgia, serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = 'rgba(4,20,30,.7)'; c.fillText(text, W / 2 + 3, H * 0.53 + 4, W - 120);
      c.fillStyle = '#f6e9c8'; c.fillText(text, W / 2, H * 0.53, W - 120);
      const map = new THREE.CanvasTexture(cv);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
      return bothSides(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.16 })), gap);
    },
    // lamplight lying on a deck x0..x1, z0..z1; the lamp hangs over lx, lz
    pool(x0, x1, z0, z1, lx, lz, r) {
      const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0), u = g.attributes.uv, p = g.attributes.position;
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      for (let i = 0; i < 4; i++) u.setXY(i, (p.getX(i) + cx - lx) / (2 * r) + 0.5, (cz - p.getY(i) - lz) / (2 * r) + 0.5);
      const o = new THREE.Mesh(g);
      o.rotation.x = -PI / 2;
      o.position.set(cx, 0, cz);
      return o;
    },
  };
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
  const T = TIMBER, F = FITTINGS, g = new THREE.Group(), k = new THREE.Group(), f = T.frame(0.34), r = T.ropes(), p = riverAt(Math.min(st.d, FERRY.length - 0.01));
  for (let i = 0; i < 13; i++) {
    const z = -1.57 + i * 0.262;
    f.box(3.0 + (i * 7 % 4) * 0.03, 0.06, 0.247, 0, 0.37, z, T.board);
    for (const x of [-1.2, 0, 1.2]) for (const s of [-0.07, 0.07]) if (x || i) F.nail(k, x + (i * 3 % 5 - 2) * 0.006, 0.4025, z + s);
  }
  for (const x of [-1.2, 0, 1.2]) f.box(0.14, 0.16, 3.4, x, 0.26, 0, T.post);
  for (const s of [-1, 1]) {                             // boards round the edge, tucked under the deck
    f.box(0.045, 0.2, 3.3, s * 1.475, 0.235, 0, T.rail);
    f.box(2.9, 0.17, 0.045, 0, 0.25, s * 1.66, T.rail);
  }
  for (const x of [-1.36, 1.36]) {
    for (const z of [-1.5, 1.5]) { f.pile(0.13, -0.75, 1.22, x, z, T.post); F.hoop(k, x, 0.52, z, 0.135); }
    f.box(0.12, 0.76, 0.12, x, 0.7, 0, T.post);              // ends inside the rail
    f.box(0.15, 0.07, 3.3, x, 1.085, 0, T.rail);
    f.box(0.06, 0.1, 3.1, x, 0.74, 0, T.rail);
    f.beam([x, -0.4, -1.45], [x, 0.24, 1.45], 0.06, 0.13, T.post);
    for (const s of [-1, 1]) F.bolt(k, x + s * 0.066, 0.74, 0, s);
  }
  f.box(0.14, 2.7, 0.14, 0, 1.25, -1.5, T.post);
  for (const x of [-1.36, 1.36]) r.coil(x, 0.83, 1.5, 0.15, x < 0 ? 0.4 : 2.6);
  F.cleat(k, -1.0, 0.4, 0.9); F.cleat(k, 1.0, 0.4, 0.9);
  F.lifebuoy(k, 0, 1.36, -1.36);
  F.lantern(k, 0, 2.6, -1.5);
  // read from the boat and from the bank, with the post between the two faces
  f.box(1.72, 0.4, 0.17, 0, 2.25, -1.5, T.post);
  const sign = F.sign(st.name.toUpperCase(), 1.62, 0.32, 0.182), pool = F.pool(-1.52, 1.52, -1.69, 1.69, 0, -1.2, 3);
  sign.position.set(0, 2.25, -1.5);
  pool.position.y = 0.41;
  g.add(sign, f.mesh(), r.mesh(), F.mesh(k), pool);
  g.position.set(st.jx, 0, st.jz);
  g.rotation.y = Math.atan2(p.dx, p.dz);
  scene.add(g);
  STREET.hang([[st.jx - p.dx * 1.5, st.jz - p.dz * 1.5, 2.8]], pool);
}

// ---------- the quay on the rowing lake ----------
{
  const T = TIMBER, F = FITTINGS, q = new THREE.Group(), k = new THREE.Group(), f = T.frame(0.66), r = T.ropes(), top = 0.725;
  for (let i = 0; i < 54; i++) {
    const x = -6.87 + i * 0.2593;
    f.box(0.244, 0.07, 4 + (i * 5 % 4) * 0.025, x, top - 0.035, 0, T.board);
    for (const z of [-1.6, 0, 1.6]) for (const s of [-0.065, 0.065]) F.nail(k, x + s, top + 0.0025, z + (i * 3 % 5 - 2) * 0.008);
  }
  for (const z of [-1.6, 0, 1.6]) f.box(13.9, 0.2, 0.16, 0, top - 0.17, z, T.post);
  for (const s of [-1, 1]) {
    f.box(13.8, 0.2, 0.05, 0, top - 0.175, s * 1.96, T.rail);
    f.box(0.05, 0.2, 3.86, s * 6.93, top - 0.175, 0, T.rail);
  }
  for (const x of [-6, -2, 2, 6]) {
    const lamp = Math.abs(x) === 6;
    for (const z of [-1.75, 1.75]) f.pile(0.16, -0.8, z > 0 ? top - 0.05 : lamp ? 3.4 : 1.42, x, z, T.post);
    f.box(0.14, 0.16, 3.7, x, top - 0.34, 0, T.post);
    f.beam([x + 0.1, -0.4, -1.6], [x + 0.1, 0.4, 1.6], 0.06, 0.13, T.rail);
    F.hoop(k, x, 0.86, -1.75, 0.168);
    if (!lamp) F.hoop(k, x, 1.34, -1.75, 0.158);
    r.coil(x, 1.08, -1.75, 0.18, 1.2 + x);
    if (!lamp) continue;
    f.box(0.1, 0.1, 0.9, x, 3.28, -1.4, T.rail);         // the arm its lantern hangs from
    f.beam([x, 2.86, -1.66], [x, 3.24, -1.2], 0.07, 0.07, T.rail);
    F.hoop(k, x, 3.06, -1.75, 0.16);
    F.lantern(k, x, 2.75, -1.08);
  }
  for (const x of [-4, 0, 4]) f.box(0.12, 0.75, 0.1, x, 0.32, -2.06, T.post);         // fenders for the boats
  for (const x of [-5, 5]) {
    F.tyre(k, x, 0.3, -2.08);
    r.line([[x, 0.5, -2.1], [x, 0.66, -2.09], [x, 0.76, -2.0], [x, 0.752, -1.85]], 0.018);
    F.cleat(k, x, top, -1.75);
  }
  for (const x of [-6, 2]) r.hang([x, 1.2, -1.75], [x + 4, 1.2, -1.75], 0.28);        // the gap is where you step into the boat
  for (const x of [-1, 1]) F.cleat(k, x, top, -1.72);
  r.heap(5.2, top, -1.0, 0.26);
  F.lifebuoy(k, 6, 1.95, -1.53);
  F.ladder(k, 7.03, -0.7, 1.45, 0.3);
  const pools = [-6, 6].map(x => {
    const o = F.pool(x < 0 ? -6.98 : 0, x < 0 ? 0 : 6.98, -2, 2, x, -1.08, 4.2);
    o.position.y = top + 0.01;
    return o;
  });
  q.add(f.mesh(), r.mesh(), F.mesh(k), ...pools);
  q.position.set(LAKE.x, 0, LAKE.z + LAKE.hd - 1);
  scene.add(q);
  [-6, 6].forEach((x, i) => STREET.hang([[LAKE.x + x, LAKE.z + LAKE.hd - 2.08, 2.9]], pools[i]));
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
