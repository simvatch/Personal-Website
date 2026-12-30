// cars.js — How every car and bus looks: bodywork, paint, reflections and wheels
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

// Gives the rest of the game:
//   makeCarMesh(type, cols)  a drivable car, front toward +z
//   paintCar(mesh, cols)     repaints one of those in place
//   carColours(type, cols)   the [body, trim, wheels] it ends up wearing
//   makeCar(color)           a small traffic car, front toward +x
//   makeBus(color)           a bus, front toward +x
//   carSize(kind)            the room one takes up: hw (half its width), front and back
//                            (from its middle). kind: a type, 'traffic' or 'bus'
//   rollWheels(mesh)         turns the wheels by however far it has moved
//   showDriver(mesh, look)   paints whoever is driving behind the glass; null: nobody
//   carDetail(reach)         swaps those further off than this for a simple version
// Each vehicle is one mesh for the bodywork, one for each wheel and a soft patch
// of shade underneath, plus a simple version of the whole thing in one mesh. The
// simple one is what casts the shadow, and all that is drawn from far away. One model per type is built the first time it is needed
// and shared by every vehicle of that type; only the paint is their own.
const CAR_CREAM = '#f3ead6';   // the trim and wheels before anyone paints them

const { makeCarMesh, paintCar, carColours, makeCar, makeBus, carSize, rollWheels, carDetail, showDriver } = (() => {
  const PI = Math.PI, { sin, cos, sqrt, abs, min, max } = Math;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => min(b, max(a, x));

  // ---------- pictures: one sheet for the plate and signs, one of the surroundings ----------
  const canvas = (w, h, draw) => {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    draw(cv.getContext('2d'));
    return cv;
  };
  const sheet = new THREE.CanvasTexture(canvas(512, 256, x => {
    x.fillStyle = '#ffffff';
    x.fillRect(0, 0, 512, 256);
    const sign = (sx, sy, text, bg, fg, font, tx = 128) => {
      x.fillStyle = bg; x.fillRect(sx, sy, 256, 64);
      x.fillStyle = fg; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(text, sx + tx, sy + 35);
    };
    sign(0, 0, 'SELO 26', '#f7f4ea', '#1c1c1c', 'bold 46px Arial', 142);
    x.fillStyle = '#2858b8'; x.fillRect(0, 0, 30, 64);
    sign(256, 0, 'TAXI', '#fff3c0', '#1c1c1c', 'bold 44px Arial');
    sign(0, 64, 'Na Selo', '#17150f', '#ffb52e', 'bold 44px Arial');
  }));
  sheet.colorSpace = THREE.SRGBColorSpace;
  sheet.anisotropy = 4;
  const PLAIN = [0.75, 0.25, 0.75, 0.25];              // a white spot: no picture
  const PIC = { plate: [0, 0.75, 0.5, 1], taxi: [0.5, 0.75, 1, 1], selo: [0, 0.5, 0.5, 0.75] };

  // What the paint reflects: sky, clouds, the sun, a row of trees and a few houses
  const around = new THREE.CanvasTexture(canvas(512, 256, x => {
    x.scale(0.5, 0.5);
    let g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#5f9fd6'); g.addColorStop(0.6, '#a9d2ee'); g.addColorStop(1, '#f4f6ee');
    x.fillStyle = g; x.fillRect(0, 0, 1024, 256);
    x.fillStyle = 'rgba(255,255,255,.8)';
    for (const [a, b, w] of [[120, 90, 90], [190, 105, 70], [470, 70, 110], [560, 90, 80], [800, 110, 100], [900, 95, 60]]) {
      x.beginPath(); x.ellipse(a, b, w, 16, 0, 0, 7); x.fill();
    }
    g = x.createRadialGradient(650, 110, 4, 650, 110, 70);
    g.addColorStop(0, '#fff'); g.addColorStop(0.25, '#fffbe8'); g.addColorStop(1, 'rgba(255,250,225,0)');
    x.fillStyle = g; x.fillRect(560, 20, 180, 180);
    g = x.createLinearGradient(0, 256, 0, 512);
    g.addColorStop(0, '#5d7a44'); g.addColorStop(0.22, '#6a6a64'); g.addColorStop(1, '#33332f');
    x.fillStyle = g; x.fillRect(0, 256, 1024, 256);
    x.fillStyle = '#35592b';
    for (let i = 0; i < 60; i++) { x.beginPath(); x.ellipse(i * 17.5, 258, 16, 14 + (i * 37 % 19), 0, 0, 7); x.fill(); }
    for (const a of [90, 330, 720, 960]) {
      x.fillStyle = '#e8dcc0'; x.fillRect(a, 226, 60, 34);
      x.fillStyle = '#a8442e'; x.beginPath(); x.moveTo(a - 8, 228); x.lineTo(a + 30, 202); x.lineTo(a + 68, 228); x.fill();
    }
  }));
  around.mapping = THREE.EquirectangularReflectionMapping;
  around.colorSpace = THREE.SRGBColorSpace;

  // The soft shade on the ground under a car
  const shade = new THREE.MeshBasicMaterial({
    color: 0x000000, transparent: true, opacity: 0.6, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    map: new THREE.CanvasTexture(canvas(64, 128, x => {
      const im = x.createImageData(64, 128);
      for (let j = 0; j < 128; j++) for (let i = 0; i < 64; i++) {
        const dx = max(0, abs(i - 31.5) - 12), dy = max(0, abs(j - 63.5) - 44);
        const t = clamp(1 - Math.hypot(dx, dy) / 19, 0, 1);
        const o = (j * 64 + i) * 4;
        im.data[o] = im.data[o + 1] = im.data[o + 2] = 255;
        im.data[o + 3] = 255 * t * t * (3 - 2 * t);
      }
      x.putImageData(im, 0, 0);
    })),
  });

  // ---------- the one material: every part carries its own colour and finish ----------
  // tint = colour + whose paint it wears (0 its own, 1 body, 2 trim, 3 wheels)
  // surf = roughness, metalness, glow, grain (0 none, 1 painted, above 1 the upper
  //        part from that height minus one is cream, as on the buses)
  const NOISE = `
float carH(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float carN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(carH(i),carH(i+vec3(1,0,0)),f.x),mix(carH(i+vec3(0,1,0)),carH(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(carH(i+vec3(0,0,1)),carH(i+vec3(1,0,1)),f.x),mix(carH(i+vec3(0,1,1)),carH(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
  // The village's shadow map is coarse, so a car looks a little way off its own
  // surface for it: otherwise its sides come out striped with their own shadow.
  const SHADOW_V = THREE.ShaderChunk.shadowmap_vertex
    .replace('directionalLightShadows[ i ].shadowNormalBias', '0.16');
  const ENV_F = THREE.ShaderChunk.envmap_physical_pars_fragment
    .replaceAll('* envMapIntensity', '* mix( 0.6, 1.0, vSurf.y )');
  const col = c => new THREE.Color(c);

  function paintJob(body, trim, wheel) {
    const m = new THREE.MeshStandardMaterial({ map: sheet, envMap: around, side: THREE.DoubleSide });
    const u = m.userData.paint = { carBody: { value: col(body) }, carTrim: { value: col(trim) }, carWheel: { value: col(wheel) } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = `attribute vec4 tint, surf;
uniform vec3 carBody, carTrim, carWheel;
varying vec3 vTint, vAt; varying vec4 vSurf;
` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vAt = position; vSurf = surf;
  vTint = tint.w < .5 ? tint.rgb : tint.w < 1.5 ? carBody : tint.w < 2.5 ? carTrim : carWheel;`)
        .replace('#include <shadowmap_vertex>', SHADOW_V);
      s.fragmentShader = 'varying vec3 vTint, vAt; varying vec4 vSurf;\n' + NOISE + s.fragmentShader
        .replace('#include <envmap_physical_pars_fragment>', ENV_F)
        .replace('#include <color_fragment>', `
  vec3 carTone = vTint;
  if (vSurf.w > .5) {
    if (vSurf.w > 1.01) carTone = mix(carTone, vec3(.896, .823, .672), smoothstep(-.004, .004, vAt.y + 1. - vSurf.w));
    vec3 q = vAt * 5. + 55.;
    carTone *= 1. + (carN(q) * .6 + carN(q * 3.1 + 5.) * .4 - .5) * .32;
    carTone *= mix(.72, 1., smoothstep(.1, .5, vAt.y));
  }
  diffuseColor.rgb *= carTone;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSurf.x;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.y;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vSurf.z;');
    };
    m.customProgramCacheKey = () => 'na-selo-car';
    return m;
  }
  const windscreen = new THREE.MeshStandardMaterial({ color: 0xa8dcea, roughness: 0.05, metalness: 0.4,
    transparent: true, opacity: 0.45, side: THREE.DoubleSide, envMap: around });

  // ---------- finishes ----------
  const fin = (c, r, m = 0, glow = 0, slot = 0, grain = 0) => ({ c: col(c), r, m, glow, slot, grain });
  const dark = fin(0x24262a, 0.75), chrome = fin(0xe4e8ea, 0.16, 1), glass = fin(0x8cc8dc, 0.12, 0.45);
  const shine = fin(0xd8ebf2, 0.3, 0, 0.12), lens = fin(0xfff6dc, 0.12, 0.25, 0.28);
  const amber = fin(0xf08a1c, 0.25, 0, 0.12), tail = fin(0xc01818, 0.2, 0, 0.2), tyre = fin(0x2b2a2b, 0.92);
  const paint = c => fin(c, 0.3, 0.05, 0, 0, 1);
  const bodyF = fin(0xffffff, 0.3, 0.05, 0, 1, 1), trimF = fin(0xffffff, 0.3, 0.05, 0, 2, 1), rimF = fin(0xffffff, 0.4, 0, 0, 3);
  const picture = (at, glow) => ({ ...fin(0xffffff, 0.6, 0, glow), at });
  const plate = picture(PIC.plate, 0), taxiSign = picture(PIC.taxi, 0.45), seloSign = picture(PIC.selo, 0.6);
  const clear = { clear: true };
  // the front (4) or both ends (4 and 5) of a box can carry a picture
  const signBox = (pic, both) => [dark, dark, dark, dark, pic, both ? pic : dark];

  // ---------- building blocks ----------
  // Parts are ordinary meshes while a model is put together, with a finish in
  // place of a material; weld() then turns the lot into one piece of geometry.
  const mk = (geo, f, par, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, windscreen);
    m.finish = f;
    m.position.set(x, y, z);
    par.add(m);
    return m;
  };
  const grp = (par, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    par.add(g);
    return g;
  };
  const geo = (P, I) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    return g;
  };
  let simple = false;            // building the far-away version: fewer corners, no small parts
  // a rounded rectangle, as points
  function outline(u0, u1, v0, v1, r) {
    const p = [], q = simple ? 1 : 3;
    r = min(r, (u1 - u0) / 2.01, (v1 - v0) / 2.01);
    [[u1 - r, v1 - r], [u0 + r, v1 - r], [u0 + r, v0 + r], [u1 - r, v0 + r]].forEach(([x, y], k) => {
      for (let i = 0; i <= q; i++) { const a = (k + i / q) * PI / 2; p.push([x + r * cos(a), y + r * sin(a)]); }
    });
    const o = [];
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length];
      o.push(a);
      const gap = Math.hypot(a[0] - b[0], a[1] - b[1]), long = simple ? (gap > 1 ? 2 : 1) : gap > 1 ? 6 : gap > 0.12 ? 3 : 1;
      if (i % (q + 1) === q)
        for (let j = 1; j < long; j++) o.push([mix(a[0], b[0], j / long), mix(a[1], b[1], j / long)]);
    });
    return o;
  }
  // A thin sheet lying on a curved surface: fn(u, v, off) is the point on it
  function panel(fn, off, u0, u1, v0, v1, r, f, par) {
    const o = outline(u0, u1, v0, v1, r), cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, n = o.length;
    const size = max(u1 - u0, v1 - v0), K = simple ? (size > 1 ? 2 : 1) : size > 1 ? 6 : size > 0.3 ? 3 : 1, P = [], I = [];
    if (simple) { if (size < 0.12) return; off += 0.012; }
    for (let k = 1; k <= K; k++) for (const [a, b] of o) P.push(...fn(mix(cu, a, k / K), mix(cv, b, k / K), off));
    P.push(...fn(cu, cv, off));
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      I.push(n * K, i, j);
      for (let k = 0; k < K - 1; k++) I.push(k * n + i, (k + 1) * n + i, (k + 1) * n + j, k * n + i, (k + 1) * n + j, k * n + j);
    }
    return mk(geo(P, I), f, par);
  }
  // the same, but only its edge, w wide
  function edging(fn, off, u0, u1, v0, v1, r, w, f, par) {
    const a = outline(u0, u1, v0, v1, r), n = a.length, P = [], I = [];
    const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, ku = 1 - 2 * w / (u1 - u0), kv = 1 - 2 * w / (v1 - v0);
    for (const p of a) P.push(...fn(p[0], p[1], off));
    for (const p of a) P.push(...fn(cu + (p[0] - cu) * ku, cv + (p[1] - cv) * kv, off));
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; I.push(i, j, n + j, i, n + j, n + i); }
    return mk(geo(P, I), f, par);
  }
  const tube = (pts, r, f, par, seg = 5, n = 12) => {
    if (simple && r < 0.02) return;
    mk(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), simple ? Math.ceil(n / 3) : n, r, simple ? 3 : seg), f, par);
  };
  // a box with its edges rounded off
  function rbox(w, h, d, r) {
    if (simple) return new THREE.BoxGeometry(w, h, d);
    const g = new THREE.BoxGeometry(2, 2, 2, 3, 3, 3), p = g.attributes.position, nn = g.attributes.normal;
    const I = [w / 2 - r, h / 2 - r, d / 2 - r];
    for (let i = 0; i < p.count; i++) {
      const v = [p.getX(i), p.getY(i), p.getZ(i)], q = [], o = [];
      v.forEach((t, a) => { q[a] = Math.sign(t) * I[a]; o[a] = abs(t) > 0.5 ? Math.sign(t) : 0; });
      const l = Math.hypot(...o) || 1;
      p.setXYZ(i, q[0] + o[0] / l * r, q[1] + o[1] / l * r, q[2] + o[2] / l * r);
      nn.setXYZ(i, o[0] / l, o[1] / l, o[2] / l);
    }
    return g;
  }
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

  function weld(root, wanted = m => !m.finish.clear) {
    root.updateMatrixWorld(true);
    const P = [], N = [], T = [], S = [], U = [], I = [];
    const v = new THREE.Vector3(), nm = new THREE.Matrix3();
    root.traverse(m => {
      if (!m.isMesh || !wanted(m)) return;
      const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, at = P.length / 3;
      nm.getNormalMatrix(m.matrixWorld);
      for (let i = 0; i < p.count; i++) {
        const f = Array.isArray(m.finish) ? m.finish[i >> 2] : m.finish;
        v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); P.push(v.x, v.y, v.z);
        v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z);
        if (!f.clear) { T.push(f.c.r, f.c.g, f.c.b, f.slot); S.push(f.r, f.m, f.glow, f.grain); }
        const w = f.at || PLAIN;
        U.push(uv ? mix(w[0], w[2], uv.getX(i)) : w[0], uv ? mix(w[1], w[3], uv.getY(i)) : w[1]);
      }
      const count = g.index ? g.index.count : p.count;
      for (let i = 0; i < count; i++) I.push(at + (g.index ? g.index.getX(i) : i));
      g.dispose();
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    if (T.length) {
      g.setAttribute('tint', new THREE.Float32BufferAttribute(T, 4));
      g.setAttribute('surf', new THREE.Float32BufferAttribute(S, 4));
    }
    g.setIndex(I);
    g.computeBoundingSphere();
    return g;
  }

  // ---------- parts several of them share ----------
  const seat = (g, x, y, z, k = 1) => {
    const leather = paint(0x8a5c34);
    mk(rbox(0.42 * k, 0.12, 0.42 * k, 0.05), leather, g, x, y + 0.04, z);
    mk(rbox(0.42 * k, 0.44 * k, 0.11, 0.05), leather, g, x, y + 0.24 * k, z - 0.2 * k).rotation.x = -0.15;
  };
  const steering = (g, x, y, z) => {
    mk(new THREE.TorusGeometry(0.12, 0.014, 5, 14), dark, g, x, y, z).rotation.x = -0.5;
    tube([V(x, y, z), V(x, y - 0.1, z + 0.18)], 0.014, dark, g, 5, 2);
  };
  // the open cockpit of a car without a roof
  const cockpit = (o, x, a, b) => {
    panel((u, v, k) => [u, o.tp(v) + 0.025 + k, v], 0.004, -x, x, a, b, 0.08, dark, o.g);
    const p = outline(-x, x, a, b, 0.08).map(([u, v]) => V(u, o.tp(v) + 0.03, v));
    p.push(p[0]);
    tube(p, 0.022, bodyF, o.g, 5, 32);
  };
  const spareWheel = (g, y, z, r, cover, f) => {
    const w = grp(g, 0, y, z);
    w.rotation.x = PI / 2;
    mk(new THREE.CylinderGeometry(r, r, 0.16, 18), tyre, w);
    mk(new THREE.CylinderGeometry(cover, cover, 0.02, 18), f, w, 0, -0.085, 0);
  };

  // ---------- the models ----------
  // Front toward +z. k = metres to one unit of the rest: z = back and front, W = half
  // the width, base = bottom of the bodywork, top = [z, height] along it, wh = axles,
  // r = wheel size, cab = [back, front] of the cabin at its bottom and its roof, y and
  // cw = its heights and half widths, win = side windows as fractions of its length.
  // Sized against the villagers, who are 1.9 m tall: a family car is as tall as
  // they are, big heads and all, a van stands over them, and a bus is getting on for twice their height.
  const family = {
    k: 1.16,
    z: [-1.46, 1.46], W: 0.68, base: 0.22, top: [[-1.46, 0.88], [-0.9, 0.93], [0.6, 0.91], [1.46, 0.81]],
    wh: [-0.9, 0.92], r: 0.32, cab: [[-1.26, 0.8], [-0.88, 0.28]], y: [0.88, 1.63], cw: [0.6, 0.5],
    win: [[0.07, 0.46], [0.51, 0.94]], doors: [[-0.51, -0.332], [-0.32, 0.5]], trimRoof: true, strip: true,
  };
  const MODELS = {
    family,
    taxi: { ...family, strip: false, extra(o) {
      for (const s of [-1, 1]) for (let i = 0; i < 16; i++) for (const j of [0, 1]) if ((i + j) % 2 === 0) {
        const a = -0.52 + i * 0.066, y = 0.58 + j * 0.055;
        panel(o.side(s), 0.007, a, a + 0.066, y, y + 0.055, 0.002, dark, o.g);
      }
      mk(rbox(0.46, 0.05, 0.2, 0.02), dark, o.g, 0, 1.67, -0.29);
      mk(box(0.42, 0.13, 0.15), signBox(taxiSign, true), o.g, 0, 1.74, -0.29);
    } },
    sports: {
      k: 1.12,
      z: [-1.36, 1.96], W: 0.67, base: 0.18, top: [[-1.36, 0.81], [-0.8, 0.84], [0.5, 0.8], [1.35, 0.76], [1.96, 0.59]],
      wh: [-0.88, 1.16], r: 0.3, tyreW: 0.22, cab: [[-1.08, 0.84], [-0.56, 0.16]], y: [0.77, 1.41], cw: [0.58, 0.45],
      win: [[0.13, 0.56], [0.6, 0.93]], doors: [[-0.42, 0.66]], lamp: 0.082, extra(o) {
        const y = o.tp(o.zb + 0.2);
        mk(rbox(1.18, 0.035, 0.24, 0.016), bodyF, o.g, 0, y + 0.17, o.zb + 0.17);
        for (const s of [-1, 1]) mk(rbox(0.04, 0.17, 0.12, 0.015), dark, o.g, s * 0.42, y + 0.08, o.zb + 0.18);
        for (const s of [-1, 1]) {   // racing stripes down the bonnet
          const a = o.cz1(0) + 0.02, b = o.zf - 0.13, n = 8, P = [], I = [];
          for (let i = 0; i <= n; i++) {
            const z = mix(a, b, i / n);
            for (const x of [s * 0.12 - 0.06, s * 0.12 + 0.06]) P.push(x, o.tp(z) + 0.038, z);
            if (i < n) I.push(i * 2, i * 2 + 2, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 1);
          }
          mk(geo(P, I), trimF, o.g);
        }
      },
    },
    suv: {
      k: 1.13,
      z: [-1.46, 1.46], W: 0.74, base: 0.34, top: [[-1.46, 1.15], [0.6, 1.15], [1.46, 1.05]], wh: [-0.92, 0.95], r: 0.35,
      cab: [[-1.4, 0.74], [-1.28, 0.36]], y: [1.11, 1.78], cw: [0.69, 0.6], win: [[0.03, 0.29], [0.34, 0.62], [0.67, 0.96]],
      doors: [[-0.46, 0], [0.03, 0.5]], strip: true, extra(o) {
        for (const s of [-1, 1])
          tube([V(s * 0.46, 1.78, -1.15), V(s * 0.46, 1.87, -1.05), V(s * 0.46, 1.87, 0.1), V(s * 0.46, 1.78, 0.2)], 0.02, chrome, o.g, 6, 14);
        spareWheel(o.g, 0.95, o.zb - 0.09, 0.3, 0.22, trimF);
      },
    },
    van: {
      k: 1.14,
      z: [-1.65, 1.65], W: 0.74, base: 0.27, top: [[-1.65, 1.16], [1, 1.16], [1.65, 1]], wh: [-1.08, 1.1], r: 0.32, big: true,
      cab: [[-1.6, 1.38], [-1.54, 0.94]], y: [1.12, 2], cw: [0.71, 0.63], win: [[0.04, 0.33], [0.37, 0.66], [0.71, 0.95]],
      doors: [[0.1, 0.72]], trimRoof: true, strip: true,
    },
    pickup: {
      k: 1.12,
      z: [-1.78, 1.9], W: 0.71, base: 0.29, top: [[-0.32, 1.06], [0.9, 1.06], [1.9, 0.96]], cut: -0.32, floor: 0.76,
      wh: [-1.1, 1.2], r: 0.34, cab: [[-0.3, 1.05], [-0.24, 0.58]], y: [1.02, 1.8], cw: [0.64, 0.55], win: [[0.1, 0.9]],
      doors: [[-0.2, 0.78]], strip: true, extra(o) {
        const t = 0.06, h = 0.31, { zb, c, g } = o, y = c.floor + h / 2 - 0.03, mid = (c.cut + zb) / 2, len = c.cut - zb - 0.02;
        for (const s of [-1, 1]) {
          mk(rbox(t, h, len, 0.022), bodyF, g, s * (c.W - t / 2 - 0.004), y, mid);
          mk(rbox(t + 0.03, 0.035, len, 0.015), trimF, g, s * (c.W - t / 2 - 0.004), y + h / 2 + 0.005, mid);
        }
        mk(rbox(c.W * 2 - 0.04, h, t, 0.022), bodyF, g, 0, y, zb + t / 2 + 0.005);
        mk(rbox(c.W * 1.3, h * 0.5, 0.02, 0.008), trimF, g, 0, y + 0.01, zb - 0.002);
        // in the back: a crate of apples and a hay bale
        const wood = paint(0x9c7a52), woodD = paint(0x6e4a2e), crate = grp(g, -0.27, c.floor + 0.02, mix(zb, c.cut, 0.32));
        crate.rotation.y = 0.12;
        for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
          mk(box(0.46, 0.09, 0.025), wood, crate, 0, 0.06 + i * 0.105, s * 0.2);
          mk(box(0.025, 0.09, 0.4), wood, crate, s * 0.22, 0.06 + i * 0.105, 0);
        }
        for (const a of [-1, 1]) for (const s of [-1, 1]) mk(box(0.04, 0.34, 0.04), woodD, crate, a * 0.21, 0.17, s * 0.18);
        const red = paint(0xc8382c), green = paint(0x8fae3a);
        for (let i = 0; i < 14; i++)
          mk(new THREE.SphereGeometry(0.062, 8, 6), i % 4 ? red : green, crate,
             -0.14 + (i % 4) * 0.095, 0.3 + (i * 7 % 3) * 0.014, -0.12 + (i >> 2) * 0.08);
        const bale = mk(rbox(0.5, 0.32, 0.68, 0.05), paint(0xd8b04a), g, 0.28, c.floor + 0.18, mix(zb, c.cut, 0.56));
        for (const s of [-0.16, 0.16]) mk(box(0.51, 0.33, 0.018), woodD, bale, 0, 0, s);
      },
    },
    limo: {
      k: 1.12,
      z: [-2.15, 2.15], W: 0.69, base: 0.21, top: [[-2.15, 0.89], [-1.5, 0.94], [1.2, 0.92], [2.15, 0.82]], wh: [-1.45, 1.45], r: 0.32,
      cab: [[-1.82, 1.11], [-1.46, 0.6]], y: [0.89, 1.63], cw: [0.6, 0.5], win: [[0.04, 0.23], [0.26, 0.46], [0.49, 0.69], [0.72, 0.95]],
      doors: [[-1.08, -0.5], [0.42, 1.05]], trimRoof: true, strip: true, extra(o) {
        mk(new THREE.ConeGeometry(0.014, 0.09, 6), chrome, o.g, 0, 0.9, o.zf - 0.12);
        for (const s of [-1, 1]) {   // a little flag on each wing
          tube([V(s * 0.6, 0.83, 1.72), V(s * 0.6, 1.1, 1.72)], 0.006, chrome, o.g, 4, 1);
          mk(box(0.006, 0.08, 0.13), paint(s > 0 ? 0xc8382c : 0xd9a03c), o.g, s * 0.6, 1.06, 1.65);
        }
      },
    },
    hatchback: {
      k: 1.2,
      z: [-1.08, 1.08], W: 0.62, base: 0.2, top: [[-1.08, 0.84], [0.4, 0.84], [1.08, 0.75]], wh: [-0.66, 0.68], r: 0.285,
      cab: [[-1.03, 0.56], [-0.86, 0.12]], y: [0.81, 1.53], cw: [0.55, 0.45], win: [[0.08, 0.44], [0.5, 0.93]],
      doors: [[-0.32, 0.35]], trimRoof: true, strip: true,
    },
    jeep: {
      k: 1.14,
      z: [-1.3, 1.3], W: 0.7, base: 0.41, top: [[-1.3, 1.05], [1.3, 1.02]], wh: [-0.84, 0.86], r: 0.38, rc: 0.12, re: 0.07, open: true,
      cab: [[-1.1, 0.52], [-1.1, 0.38]], y: [1.03, 1.6], cw: [0.6, 0.56], win: [], doors: [[-0.33, 0.3]], steel: true, extra(o) {
        const g = o.g;
        cockpit(o, 0.54, -1.12, 0.42);
        for (const x of [-0.27, 0.27]) seat(g, x, 1.05, -0.12);
        mk(rbox(0.95, 0.12, 0.32, 0.05), paint(0x8a5c34), g, 0, 1.1, -0.82);
        steering(g, 0.27, 1.28, 0.22);
        mk(rbox(1.08, 0.12, 0.12, 0.04), bodyF, g, 0, 1.11, 0.4);
        panel(o.front, 0, -0.53, 0.53, 0.07, 0.54, 0.05, clear, g);
        edging(o.front, 0.006, -0.57, 0.57, 0.03, 0.58, 0.07, 0.045, bodyF, g);
        tube([V(-0.56, 1.02, -0.42), V(-0.56, 1.64, -0.42), V(-0.5, 1.72, -0.42), V(0.5, 1.72, -0.42), V(0.56, 1.64, -0.42), V(0.56, 1.02, -0.42)],
             0.03, trimF, g, 7, 30);
        for (const s of [-1, 1]) tube([V(s * 0.52, 1.68, -0.42), V(s * 0.55, 1.05, -1.08)], 0.024, trimF, g, 6, 2);
        spareWheel(g, 0.82, o.zb - 0.1, 0.32, 0.19, rimF);
      },
    },
    buggy: {
      k: 1.2,
      z: [-1, 1], W: 0.4, base: 0.28, top: [[-1, 0.57], [-0.3, 0.62], [0.3, 0.62], [1, 0.49]], wh: [-0.76, 0.78], r: 0.32,
      rc: 0.24, re: 0.1, rs: 0.09, out: true, poke: 0.26, lamp: 0.085, open: true, noGrille: true, noMirrors: true,
      cab: [[-0.6, 0.3], [-0.6, 0.2]], y: [0.61, 0.95], cw: [0.36, 0.34], win: [], doors: [], extra(o) {
        const g = o.g, h = 1.34;
        cockpit(o, 0.32, -0.5, 0.26);
        for (const x of [-0.16, 0.16]) seat(g, x, 0.62, -0.26, 0.72);
        steering(g, 0.16, 0.8, 0.06);
        for (const z of [-0.52, 0.3])
          tube([V(-0.38, 0.5, z), V(-0.38, h - 0.08, z * 0.9), V(-0.31, h, z * 0.88), V(0.31, h, z * 0.88), V(0.38, h - 0.08, z * 0.9), V(0.38, 0.5, z)],
               0.024, trimF, g, 6, 28);
        for (const s of [-1, 1]) {
          tube([V(s * 0.33, h, 0.26), V(s * 0.33, h, -0.46)], 0.022, trimF, g, 6, 1);
          tube([V(s * 0.35, h - 0.03, -0.46), V(s * 0.3, 0.55, -0.92)], 0.022, trimF, g, 6, 1);
          tube([V(s * 0.38, 0.46, -0.52), V(s * 0.44, 0.46, -0.1), V(s * 0.38, 0.46, 0.3)], 0.024, trimF, g, 6, 8);
          for (const z of o.c.wh) {
            for (const d of [-0.1, 0.1]) tube([V(s * 0.3, 0.39, z + d), V(s * 0.56, 0.33, z)], 0.02, dark, g, 5, 1);
            const P = [], I = [];                               // mudguard
            for (let i = 0; i <= 10; i++) {
              const a = mix(0.25, 2.7, i / 10);
              for (const x of [0.48, 0.7]) P.push(s * x, 0.32 + sin(a) * 0.38, z + cos(a) * 0.38);
              if (i < 10) I.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2);
            }
            mk(geo(P, I), bodyF, g);
          }
        }
        mk(rbox(0.44, 0.2, 0.3, 0.04), dark, g, 0, 0.67, -0.8);   // the engine, out in the open
        for (const s of [-1, 1]) mk(new THREE.CylinderGeometry(0.03, 0.035, 0.34, 8), chrome, g, s * 0.15, 0.77, -0.93).rotation.x = 0.5;
        for (const x of [-0.2, 0.2]) {
          mk(new THREE.CylinderGeometry(0.06, 0.05, 0.05, 12), chrome, g, x, h + 0.06, 0.27).rotation.x = PI / 2;
          mk(new THREE.CircleGeometry(0.052, 12), lens, g, x, h + 0.06, 0.297);
        }
      },
    },
    traffic: {
      k: 1.2,
      z: [-1.1, 1.1], W: 0.51, base: 0.23, top: [[-1.1, 0.85], [0.4, 0.85], [1.1, 0.75]], wh: [-0.67, 0.67], r: 0.27, tyreW: 0.15,
      cab: [[-1.02, 0.6], [-0.8, 0.18]], y: [0.82, 1.52], cw: [0.44, 0.36], win: [[0.08, 0.47], [0.53, 0.92]],
      doors: [[-0.32, -0.252], [-0.24, 0.317]], lamp: 0.08, trimRoof: true, strip: true,
    },
    bus: {
      k: 1.25,
      z: [-2.3, 2.3], W: 0.6, base: 0.26, top: [[-2.3, 2.56], [2.3, 2.56]], wh: [-1.4, 1.0], r: 0.35, shell: true, split: 2.35,
      rc: 0.17, re: 0.13, rs: 0.13, lampY: 0.66, lamp: 0.075, noGrille: true, noMirrors: true, steel: true, doors: [], win: [], extra(o) {
        const { g, side, nose, back, window } = o;
        for (const s of [-1, 1]) {
          const f = side(s);
          panel(f, 0.010, -2.1, 2.1, 1.2, 2.28, 0.09, dark, g);
          for (let i = 0; i < 5; i++) if (s > 0 || (i !== 2 && i !== 4))
            panel(f, 0.017, -2.05 + i * 0.83, -1.27 + i * 0.83, 1.25, 2.23, 0.05, glass, g);
          panel(f, 0.006, -1.0, 0.98, 0.5, 0.59, 0.03, trimF, g);
        }
        for (const [a, b] of [[-0.38, 0.42], [1.41, 2.09]]) {   // two sets of glass doors on the kerb side
          const f = side(-1), m = (a + b) / 2;
          panel(f, 0.015, a, b, 0.34, 2.25, 0.04, dark, g);
          for (const [p, q] of [[a + 0.025, m - 0.01], [m + 0.01, b - 0.025]]) panel(f, 0.022, p, q, 0.46, 2.21, 0.03, glass, g);
        }
        panel(nose, 0.010, -0.55, 0.55, 1.0, 2.4, 0.12, dark, g);
        window(nose, -0.51, 0.51, 1.07, 2.06, 0.008);
        g.glazed = { front: nose, frontOut: 0.008, u: 0.25, w: 0.23, lo: 1.07, hi: 1.78, flank: side, side: 1.66, sideW: 0.24, sideLo: 1.25, sideHi: 1.96, sideOut: 0.006, sides: [1] };
        mk(box(0.86, 0.19, 0.03), signBox(seloSign), g, 0, 2.23, 2.312);
        window(back, -0.44, 0.44, 1.38, 2.15);
        for (const x of [-0.4, 0.08]) tube([V(...nose(x, 1.1, 0.02)), V(...nose(x + 0.24, 1.34, 0.02))], 0.007, dark, g, 4, 2);
        for (const s of [-1, 1]) {
          const x = o.c.W;
          tube([V(s * (x - 0.12), 2.08, 2.12), V(s * (x + 0.08), 2.08, 2.22), V(s * (x + 0.1), 1.95, 2.22)], 0.011, dark, g, 5, 7);
          mk(rbox(0.07, 0.24, 0.04, 0.018), dark, g, s * (x + 0.1), 1.88, 2.22);
        }
        mk(rbox(0.8, 0.13, 1.1, 0.05), trimF, g, 0, 2.61, -0.9);
        mk(rbox(0.6, 0.1, 0.6, 0.04), trimF, g, 0, 2.6, 0.9);
      },
    },
  };

  // ---------- putting one together ----------
  function buildBody(c) {
    const root = new THREE.Group(), g = root, [zb, zf] = c.z;
    const soft = c.big ? 0.7 : 1, CROWN = 0.03;
    const rc = c.rc ?? 0.26 * soft, re = c.re ?? 0.1, rs = c.rs ?? 0.07;     // how rounded the corners, ends and shoulders are
    const R = c.out ? 0 : c.r * 1.13;                                        // wheel arches
    const solid = !c.shell && !c.open;
    const body = c.split ? { ...bodyF, grain: 1 + c.split * c.k } : bodyF;   // the height it ends up at

    // the shape of the bodywork: how high and how wide it is at every point
    const line = z => {
      const t = c.top;
      if (z <= t[0][0]) return t[0][1];
      for (let i = 1; i < t.length; i++)
        if (z <= t[i][0]) return mix(t[i - 1][1], t[i][1], (z - t[i - 1][0]) / (t[i][0] - t[i - 1][0]));
      return t[t.length - 1][1];
    };
    const ends = (z, r) => { const d = min(z - zb, zf - z); return d >= r ? 0 : r - sqrt(max(0, r * r - (r - d) ** 2)); };
    const tp = z => c.cut !== undefined && z < c.cut ? c.floor - ends(z, 0.03)
      : (line(z - 0.1) + line(z) + line(z + 0.1)) / 3 - ends(z, re);
    const wide = z => c.W - ends(z, rc) - 0.03 * max(0, abs(z - (zb + zf) / 2) / (zf - zb) * 2 - 0.5);
    const at = (z, y) => {
      if (c.shell) return wide(z) - 0.03 * clamp((y - c.base) / (c.top[0][1] - c.base), 0, 1) ** 2;
      const m = mix(c.base, c.y[0], 0.55), h = c.y[0] - c.base;
      return wide(z) - 0.03 * ((y - m) / h * 2) ** 2
        - 0.014 * clamp((c.y[0] - 0.09 - y) / 0.03, 0, 1) * clamp((y - c.base) / 0.25, 0, 1);
    };
    const bottom = z => {
      let b = c.base + ends(z, re * 0.7);
      for (const w of c.wh) { const d = abs(z - w); if (d < R) b = max(b, sqrt(R * R - d * d) + c.r); }
      return min(b, tp(z) - 0.02);
    };
    // slices along the car: close together at the ends and round the wheels
    let zs = [];
    const e = max(rc, re), E = simple ? 2 : 5, K = simple ? 5 : 10, M = simple ? 4 : c.shell ? 6 : 12;
    for (let i = 0; i <= E; i++) { const d = e * (1 - cos(i / E * PI / 2)); zs.push(zb + d, zf - d); }
    for (let i = 1; i < M; i++) zs.push(mix(zb + e, zf - e, i / M));
    if (!c.out) for (const w of c.wh) {
      zs = zs.filter(z => abs(z - w) > R + 0.02);
      for (let i = 0; i <= K; i++) zs.push(w - cos(i / K * PI) * (R - 0.0005));
      zs.push(w - R - 0.001, w + R + 0.001);
    }
    if (c.cut !== undefined) { zs = zs.filter(z => abs(z - c.cut) > 0.02); zs.push(c.cut - 0.0005, c.cut + 0.0005); }
    zs = zs.filter(z => z >= zb - 1e-6 && z <= zf + 1e-6).sort((a, b) => a - b);
    const slice = z => {
      const b = bottom(z), t = tp(z), r = min(rs, (t - b) * 0.45, wide(z) * 0.9), h = [];
      const ns = simple ? 2 : c.shell ? 3 : 6, na = simple ? 1 : 3, nt = simple ? 2 : 4;
      for (let i = 0; i <= ns; i++) { const y = mix(b, t - r, i / ns); h.push([at(z, y), y]); }
      const x0 = at(z, t - r), x1 = x0 - r;
      for (let i = 1; i <= na; i++) { const a = i / na * PI / 2; h.push([x0 - r * (1 - cos(a)), t - r + r * sin(a)]); }
      const o = h.map(([x, y]) => [-x, y]);
      for (let i = 1; i < nt; i++) { const f = i / nt * 2 - 1; o.push([x1 * f, t + CROWN * (1 - f * f)]); }
      return [...o, ...h.reverse()];
    };
    {
      const P = [], I = [], rings = zs.map(slice), n = rings[0].length;
      rings.forEach((r, i) => r.forEach(([x, y]) => P.push(x, y, zs[i])));
      for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < n - 1; j++) {
        const a = i * n + j, b = a + n;
        I.push(a, b, b + 1, a, b + 1, a + 1);
      }
      for (const [k, z] of [[0, zs[0]], [(zs.length - 1) * n, zs[zs.length - 1]]]) {
        const C = P.length / 3;
        P.push(0, (bottom(z) + tp(z)) / 2, z);
        for (let j = 0; j < n; j++) { const q = (j + 1) % n; k ? I.push(C, k + q, k + j) : I.push(C, j, q); }
      }
      mk(geo(P, I), body, g);
      const Q = [], J = [];                                                  // underneath, and inside the arches
      zs.forEach(z => { const b = bottom(z), x = at(z, b); Q.push(-x, b, z, x, b, z); });
      for (let i = 0; i < zs.length - 1; i++) { const a = i * 2; J.push(a, a + 1, a + 3, a, a + 3, a + 2); }
      const under = geo(Q, J).toNonIndexed();
      under.computeVertexNormals();
      mk(under, dark, g);
    }

    // a window: rubber seal, glass and two streaks of light
    const window = (fn, a, b, lo, hi, out = 0) => {
      const L = b - a, h = hi - lo;
      if (!simple) panel(fn, out + 0.005, a - 0.014, b + 0.014, lo - 0.014, hi + 0.014, 0.057, dark, g);
      panel(fn, out + 0.011, a, b, lo, hi, 0.045, glass, g);
      if (simple) return;
      for (const [x, w] of [[0.24, 0.13], [0.46, 0.05]])
        panel((u, v, o) => fn(clamp(u + (v - lo - h / 2) * 0.45, a, b), v, o), out + 0.016,
              a + L * x, a + L * (x + w * min(1, 0.5 / L)), lo + h * 0.14, hi - h * 0.14, 0.02, shine, g);
    };

    // the cabin
    let cz1 = () => 0, front = null;
    if (!c.shell) {
      const [y0, y1] = c.y, H = y1 - y0, rr = min(0.09, H * 0.4), cr = 0.11;
      const cz0 = t => mix(c.cab[0][0], c.cab[1][0], t);
      cz1 = t => mix(c.cab[0][1], c.cab[1][1], t);
      const cw = t => mix(c.cw[0], c.cw[1], t) + 0.012 * sin(PI * clamp(t, 0, 1));
      front = (u, v, o) => { const t = v / H; return [u * cw(t) / cw(0.4), y0 + v, cz1(t) + o]; };
      const rear = (u, v, o) => { const t = v / H; return [u * cw(t) / cw(0.4), y0 + v, cz0(t) - o]; };
      const len = cz1(0.5) - cz0(0.5);
      const flank = s => (u, v, o) => { const t = v / H; return [s * (cw(t) + o), y0 + v, mix(cz0(t), cz1(t), u / len)]; };
      const loft = (rows, f) => {
        const P = [], I = [], q = simple ? 1 : 3, n = 4 * (q + 1);
        for (const [t, ins, dy] of rows) {
          const w = cw(t) - ins, a = cz0(t) + ins, b = cz1(t) - ins, r = max(0, min(cr, cr - ins * 0.2, w * 0.99, (b - a) * 0.49));
          [[w - r, b - r], [-w + r, b - r], [-w + r, a + r], [w - r, a + r]].forEach(([x, z], k) => {
            for (let i = 0; i <= q; i++) { const A = (k + i / q) * PI / 2; P.push(x + r * cos(A), y0 + t * H + dy, z + r * sin(A)); }
          });
        }
        for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < n; i++) {
          const j = (i + 1) % n, a = k * n;
          I.push(a + i, a + n + i, a + n + j, a + i, a + n + j, a + j);
        }
        mk(geo(P, I), f, g);
      };
      if (solid) {
        const tr = 1 - rr / H, low = [], up = [[tr - 0.06, -0.006, 0]];
        for (let i = 0, n = simple ? 1 : 4; i <= n; i++) low.push([mix(-0.12, tr, i / n), 0, 0]);
        loft(low, bodyF);
        for (let i = 0, n = simple ? 1 : 3; i <= n; i++) { const a = i / n * PI / 2; up.push([tr, rr * (1 - cos(a)) - 0.006, rr * sin(a)]); }
        const flat = min(cw(tr), (cz1(tr) - cz0(tr)) / 2) - rr;
        for (let i = 1, n = simple ? 1 : 3; i <= n; i++) up.push([tr, rr + flat * i / n, rr + CROWN * (1 - (1 - i / n) ** 2)]);
        loft(up, c.trimRoof ? trimF : bodyF);
        const lo = 0.045 + CROWN * 0.6, hi = tr * H - 0.02, wx = cw(0.4) - cr * 0.72;
        for (const s of [-1, 1]) for (const [a, b] of c.win)
          window(flank(s), mix(cr * 0.55, len - cr * 0.55, a), mix(cr * 0.55, len - cr * 0.55, b), lo, hi);
        window(front, -wx, wx, lo, hi);
        const last = c.win[c.win.length - 1], at = f => mix(cr * 0.55, len - cr * 0.55, f), seen = { lo, hi };
        root.glazed = { front, frontOut: 0, u: wx * 0.46, w: wx * 0.48, ...seen, flank, side: at(mix(last[0], last[1], 0.42)), sideW: (at(last[1]) - at(last[0])) * 0.4 };
        window(rear, -wx, wx, lo + (c.big ? 0.12 : 0), hi);
        for (const x of [-0.55, 0.08])                                       // wipers
          tube([V(...front(x * wx, lo - 0.005, 0.018)), V(...front((x + 0.3) * wx, lo + 0.05, 0.022)),
                V(...front((x + 0.52) * wx, lo + min(0.1, H * 0.2), 0.018))], 0.006, dark, g, 4, 4);
      }
      if (!c.noMirrors) for (const s of [-1, 1]) {
        const m = grp(g, s * (cw(0.1) + 0.075), y0 + 0.1 + (c.big ? 0.12 : 0), mix(cz1(0.1), cz0(0.1), 0.08) - 0.05);
        mk(new THREE.SphereGeometry(0.058, 10, 7), bodyF, m).scale.set(0.95, 0.78, 0.6);
        mk(new THREE.CylinderGeometry(0.01, 0.012, 0.09, 5), dark, m, -s * 0.05, -0.025, 0).rotation.z = s * 1.1;
      }
    }

    // doors, the chrome strip and the lips of the wheel arches
    const side = s => (u, v, o) => [s * (at(u, v) + o), v, u], belt = min(...c.top.map(t => t[1])) - rs;
    for (const s of [-1, 1]) {
      const f = side(s);
      if (!simple) for (const [a, b] of c.doors) {
        edging(f, 0.004, a, b, c.base + 0.05, belt + rs * 0.35, 0.05, 0.011, dark, g);
        if (b - a > 0.2) mk(new THREE.CapsuleGeometry(0.014, 0.075, 2, 6), chrome, g, s * (at(a + 0.1, belt - 0.03) + 0.016), belt - 0.035, a + 0.1).rotation.x = PI / 2;
      }
      if (c.strip && !simple) {
        const y = mix(c.base, belt, 0.52);
        panel(f, 0.009, c.wh[0] + R + 0.03, c.wh[1] - R - 0.03, y - 0.015, y + 0.015, 0.014, chrome, g);
      }
      if (!c.out && !simple) for (const w of c.wh) {
        const p = [];
        for (let i = 0; i <= 12; i++) {
          const a = PI * i / 12, z = w - cos(a) * R, y = c.r + sin(a) * R;
          if (y >= c.base) p.push(V(s * (at(z, c.shell ? y : min(y, c.y[0])) - 0.0056), y, z));
        }
        tube(p, 0.016, body, g, 5, 14);
      }
    }

    // front and back
    const inset = (x, y = 0) => {
      const a = abs(x), k = c.W - rc, z = a > k ? rc - sqrt(max(0, rc * rc - (a - k) ** 2)) : 0, q = line(zf) - re;
      return max(z, c.shell && y > q ? re - sqrt(max(0, re * re - (y - q) ** 2)) : 0);
    };
    const nose = (u, v, o) => [u, v, zf - inset(u, v) + o], back = (u, v, o) => [u, v, zb + inset(u, v) - o];
    const by = c.base + 0.055, bumper = 0.042;
    for (const s of [1, -1]) {                                               // bumpers wrap round the corners
      const p = [];
      for (let i = -8; i <= 8; i++) { const x = i / 8 * (c.W - 0.004); p.push(V(x * 1.01, by, s > 0 ? zf - inset(x) + 0.022 : zb + inset(x) - 0.022)); }
      tube(p, bumper, chrome, g, 7, 18);
      const pl = mk(box(0.32, 0.08, 0.012), signBox(plate), g, 0, by + 0.005, s > 0 ? zf + 0.022 + bumper : zb - 0.022 - bumper);
      if (s < 0) pl.rotation.y = PI;
    }
    const fy = c.lampY ?? mix(by, line(zf) - re, 0.62), lx = c.W * 0.68, lr = min(c.lamp ?? 0.1, (line(zf) - by) * 0.42);
    const ry = c.lampY ?? mix(by, (c.cut !== undefined ? c.floor + 0.05 : line(zb) - re), 0.62), rh = lr * 0.75;
    for (const s of [-1, 1]) {
      const lamp = grp(g, s * lx, fy, zf - inset(lx) + 0.004);
      lamp.rotation.y = s * Math.atan2(inset(lx + 0.02) - inset(lx - 0.02), 0.04) * 0.6;
      if (simple) mk(new THREE.CircleGeometry(lr, 8), lens, lamp, 0, 0, 0.02);
      else {
        mk(new THREE.TorusGeometry(lr, lr * 0.17, 6, 18), chrome, lamp, 0, 0, 0.008);
        mk(new THREE.CylinderGeometry(lr, lr * 0.8, 0.02, 18, 1, true), chrome, lamp).rotation.x = PI / 2;
        mk(new THREE.SphereGeometry(lr * 0.95, 14, 8), lens, lamp, 0, 0, 0.006).scale.z = 0.42;
      }
      panel((u, v, o) => nose(s * lx + u, fy + v, o), 0.007, -lr * 0.6, lr * 0.6, -lr * 1.75, -lr * 1.32, 0.012, amber, g);
      const rf = (u, v, o) => back(s * lx + u, ry + v, o);
      panel(rf, 0.006, -lr * 1.15, lr * 1.15, -rh - 0.012, rh + 0.012, 0.035, chrome, g);
      panel(rf, 0.013, -lr * 1.03, lr * 1.03, -rh, rh, 0.03, tail, g);
      panel(rf, 0.018, -lr * 0.95, -lr * 0.2, -rh * 0.8, rh * 0.8, 0.02, amber, g);
    }
    if (!c.noGrille) {
      const gw = max(0.08, lx - lr * 1.35), gh = lr * 0.72;
      panel(nose, 0.006, -gw - 0.012, gw + 0.012, fy - gh - 0.012, fy + gh + 0.012, 0.03, chrome, g);
      panel(nose, 0.011, -gw, gw, fy - gh, fy + gh, 0.025, dark, g);
      for (let i = 0; i < 5; i++) { const y = fy + gh * ((i + 0.5) / 5 * 2 - 1) * 0.92; panel(nose, 0.017, -gw * 0.95, gw * 0.95, y - 0.006, y + 0.006, 0.005, chrome, g); }
    }
    mk(new THREE.CylinderGeometry(0.028, 0.028, 0.16, 8), chrome, g, -c.W * 0.5, c.base + 0.01, zb - 0.02).rotation.x = PI / 2;

    if (c.extra) c.extra({ c, g, zb, zf, tp, cz1, side, front, nose, back, window });
    return root;
  }

  // one wheel, its outside toward +x
  function buildWheel(c) {
    const root = new THREE.Group(), ax = grp(root), r = c.r, w = c.tyreW ?? 0.2, sh = w * 0.24, ri = r * 0.74, q = 20;
    ax.rotation.z = -PI / 2;
    if (simple) {
      mk(new THREE.CylinderGeometry(r, r, w, 10), tyre, ax);
      mk(new THREE.CircleGeometry(ri, 10), rimF, ax, 0, w / 2 + 0.01, 0).rotation.x = -PI / 2;
      return root;
    }
    const pr = [[ri * 0.98, -w / 2], [r - sh, -w / 2], [r - sh * 0.3, -w / 2 + sh * 0.25], [r, -w / 2 + sh], [r, w / 2 - sh],
                [r - sh * 0.3, w / 2 - sh * 0.25], [r - sh, w / 2], [ri, w / 2], [ri * 0.96, w / 2 - 0.02]];
    mk(new THREE.LatheGeometry(pr.map(p => new THREE.Vector2(...p)), q), tyre, ax);
    mk(new THREE.CylinderGeometry(ri * 0.98, ri * 0.98, 0.02, q), c.steel ? rimF : dark, ax, 0, w / 2 - 0.045, 0);
    mk(new THREE.TorusGeometry(ri * 0.96, 0.012, 5, q), chrome, ax, 0, w / 2 - 0.002, 0).rotation.x = PI / 2;
    if (c.steel) for (let i = 0; i < 8; i++) {
      const a = i / 8 * PI * 2;
      mk(new THREE.CylinderGeometry(ri * 0.11, ri * 0.11, 0.006, 7), dark, ax, cos(a) * ri * 0.7, w / 2 - 0.033, sin(a) * ri * 0.7);
    } else for (let i = 0; i < 5; i++) for (const o of [-0.13, 0.13]) {
      const a = i / 5 * PI * 2;
      mk(box(ri * 0.86, 0.028, 0.032), rimF, ax, cos(a + o) * ri * 0.52, w / 2 - 0.022, sin(a + o) * ri * 0.52).rotation.y = -a + o * 0.4;
    }
    mk(new THREE.SphereGeometry(ri * (c.steel ? 0.36 : 0.2), 12, 5, 0, PI * 2, 0, PI / 2), chrome, ax, 0, w / 2 - 0.03, 0).scale.y = 0.42;
    return root;
  }

  // ---------- who is at the wheel ----------
  // The glass is painted on, so the driver is too: head and shoulders just under the
  // streaks of light, on the windscreen and in the front side windows.
  const FOLK = [[0xe8b890, 0x3a2a18, 0x4a6a8a], [0x8d5524, 0x1a1a1a, 0xc8a04a], [0xf1c27d, 0x9a6a3a, 0x8a4a5a], [0xc68642, 0x2a1a10, 0x5a7a4a], [0xe8b890, 0xb8b4ac, 0x6a5a4a], [0xd9a066, 0x5a2a1a, 0x3f6a7a]]
    .map(([skin, hair, shirt]) => ({ skin, hair, shirt }));
  function buildDriver(k, look) {
    const c = MODELS[k], w = model(k).glazed, g = new THREE.Group();
    if (!w) return null;
    const dim = h => { const f = fin(h, 0.6); f.c.multiplyScalar(0.72); f.c.lerp(glass.c, 0.16); return f; };   // seen through glass
    const skin = dim(look.skin), hair = dim(look.hair), shirt = dim(look.shirt), eye = dim(0x201814);
    const bust = (fn, u, half, lo, hi, out, face) => {
      const h = hi - lo, r = min(0.13, h * 0.24, half * 0.62), y = lo + h * 0.6, body = min(half, r * 1.75);
      panel(fn, out + 0.0122, u - body, u + body, lo + 0.004, y - r * 0.92, body * 0.5, shirt, g);
      panel(fn, out + 0.0129, u - r * 0.34, u + r * 0.34, y - r * 1.25, y - r * 0.6, 0.02, skin, g);
      panel(fn, out + 0.0136, u - r, u + r, y - r, y + r, r, skin, g);
      if (face) {
        panel(fn, out + 0.0143, u - r * 1.06, u + r * 1.06, y + r * 0.3, y + r * 1.14, r * 0.5, hair, g);
        for (const s of [-1, 1]) panel(fn, out + 0.0143, u + s * r * 0.42 - r * 0.13, u + s * r * 0.42 + r * 0.13, y - r * 0.2, y + r * 0.1, r * 0.12, eye, g);
      } else {                                     // from the side: hair on top and behind, forward is +u
        panel(fn, out + 0.0143, u - r * 1.08, u + r * 0.8, y + r * 0.3, y + r * 1.14, r * 0.5, hair, g);
        panel(fn, out + 0.0143, u - r * 1.1, u - r * 0.35, y - r * 0.5, y + r * 0.9, r * 0.35, hair, g);
      }
    };
    bust(w.front, w.u, w.w, w.lo, w.hi, w.frontOut, true);
    for (const s of w.sides || [-1, 1]) bust(w.flank(s), w.side, w.sideW, w.sideLo ?? w.lo, w.sideHi ?? w.hi, w.sideOut || 0, false);
    g.scale.setScalar(c.k);
    return weld(g);
  }
  const drivers = new Map();
  function showDriver(mesh, look) {
    const u = mesh.userData, key = look ? [u.kind, look.skin, look.hair, look.shirt].join() : '';
    if ((u.driverKey || '') === key) return;
    u.driverKey = key;
    if (!look) { if (u.driver) u.driver.visible = u.driver.wanted = false; return; }
    if (!drivers.has(key)) {
      if (drivers.size > 60) drivers.clear();
      drivers.set(key, buildDriver(u.kind, look));
    }
    const shape = drivers.get(key);
    if (!shape) return;                            // an open car: they are sat in it themselves
    if (!u.driver) {
      u.driver = new THREE.Mesh(shape, u.material);
      u.driver.receiveShadow = true;
      u.near[0].parent.add(u.driver);
      u.near.push(u.driver);
    }
    u.driver.geometry = shape;
    u.driver.wanted = true;
    u.driver.visible = !u.isFar;
  }

  const wheelSpots = (c, k = 1) => [-1, 1].flatMap(s => c.wh.map(z => [s, s * (c.W - (c.tyreW ?? 0.2) / 2 + (c.poke ?? 0)) * k, c.r * k, z * k]));
  // The far-away version: everything in one piece, without the smallest parts
  function buildSimple(c) {
    simple = true;
    const root = buildBody(c);
    for (const [s, x, y, z] of wheelSpots(c)) {
      const w = buildWheel(c);
      w.position.set(x, y, z);
      w.rotation.y = s > 0 ? 0 : PI;
      root.add(w);
    }
    simple = false;
    root.scale.setScalar(c.k);
    return weld(root, m => {
      m.geometry.computeBoundingSphere();
      return !m.finish.clear && m.geometry.boundingSphere.radius > 0.07;
    });
  }
  const built = {};
  const model = k => built[k] ??= (() => {
    const c = MODELS[k], root = buildBody(c), wheel = buildWheel(c);
    let screen = false;
    root.traverse(m => { if (m.isMesh && m.finish.clear) screen = true; });
    root.scale.setScalar(c.k);
    wheel.scale.setScalar(c.k);
    return { c, glazed: root.glazed, body: weld(root), wheel: weld(wheel), screen: screen && weld(root, m => m.finish.clear), far: buildSimple(c),
             ground: new THREE.PlaneGeometry((c.W + (c.poke ?? 0)) * 3.2 * c.k, (c.z[1] - c.z[0]) * 1.3 * c.k) };
  })();
  const sizes = {};
  for (const [kind, c] of Object.entries(MODELS))      // out to the bumpers
    sizes[kind] = { hw: (c.W + (c.poke ?? 0)) * c.k + 0.02, front: c.z[1] * c.k + 0.08, back: -c.z[0] * c.k + 0.08 };
  // drawn by nobody, but it still casts a shadow
  const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });

  function assemble(k, material) {
    const { c, body, wheel, screen, far, ground } = model(k), g = new THREE.Group(), wheels = [], near = [];
    const add = (geometry, m) => {
      const o = new THREE.Mesh(geometry, m);
      o.receiveShadow = m === material;
      g.add(o);
      near.push(o);
      return o;
    };
    add(body, material);
    if (screen) add(screen, windscreen);
    for (const [s, x, y, z] of wheelSpots(c, c.k)) {
      const w = add(wheel, material);
      w.position.set(x, y, z);
      w.rotation.set(0, s > 0 ? 0 : PI, 0, 'YXZ');
      wheels.push([w, s / y]);
    }
    const under = add(ground, shade);
    under.rotation.x = -PI / 2;
    under.position.set(0, 0.034, (c.z[0] + c.z[1]) / 2 * c.k);
    const whole = new THREE.Mesh(far, ghost);
    whole.castShadow = whole.receiveShadow = true;
    g.add(whole);
    g.userData = { wheels, near, whole, material, isFar: false, paint: material.userData.paint, kind: k };
    return g;
  }

  // Colours saved before the cars were redrawn say white trim and black wheels,
  // because that was how every car came: read those two as "not repainted".
  const carColours = (type, cols = {}) => [cols.body || CAR_TYPES[type].body,
    !cols.trim || cols.trim === '#f2f2f0' ? CAR_CREAM : cols.trim,
    !cols.wheel || cols.wheel === '#232323' ? CAR_CREAM : cols.wheel];

  // Buses and traffic face +x: turn the finished model once, inside its group
  const jobs = {};
  const sideways = (k, color) => {
    const inner = assemble(k, jobs[color] ??= paintJob(color, CAR_CREAM, CAR_CREAM)), g = new THREE.Group();
    inner.rotation.y = PI / 2;
    g.add(inner);
    g.userData = { ...inner.userData, alongX: true };
    return g;
  };

  return {
    carColours,
    makeCarMesh(type = 'sports', cols = {}) {
      if (!CAR_TYPES[type]) type = 'sports';
      return assemble(type, paintJob(...carColours(type, cols)));
    },
    paintCar(mesh, cols) {
      const { paint: p, kind } = mesh.userData, [b, t, w] = carColours(kind, cols);
      p.carBody.value.set(b); p.carTrim.value.set(t); p.carWheel.value.set(w);
    },
    makeCar: color => sideways('traffic', color),
    makeBus: color => sideways('bus', color),
    showDriver,
    carSize: kind => sizes[kind] || sizes.sports,
    carDetail(reach) {
      const swap = ({ mesh }) => {
        const u = mesh.userData, d = Math.hypot(mesh.position.x - camera.position.x, mesh.position.y - camera.position.y, mesh.position.z - camera.position.z);
        const far = d > (u.isFar ? reach - 2 : reach);      // a little slack, so it never flickers on the line
        if (far === u.isFar) return;
        u.isFar = far;
        u.whole.material = far ? u.material : ghost;
        for (const o of u.near) o.visible = !far && (o !== u.driver || o.wanted);
      };
      // parked cars are empty, and I never see myself at the wheel
      for (const c of worldCars) if (c.mesh.userData.driverKey && (!c.driver || !remotePlayers.has(c.driver))) showDriver(c.mesh, null);
      if (GFX.frame > 60) vehicles.forEach((v, i) => { if (!v.mesh.userData.isFar) showDriver(v.mesh, FOLK[i % FOLK.length]); });
      worldCars.forEach(swap);
      vehicles.forEach(swap);
    },
    rollWheels(mesh) {
      const u = mesh.userData, p = mesh.position, a = mesh.rotation.y;
      if (u.wasX !== undefined) {
        const dx = p.x - u.wasX, dz = p.z - u.wasZ;
        const gone = u.alongX ? dx * cos(a) - dz * sin(a) : dx * sin(a) + dz * cos(a);
        if (gone && abs(gone) < 3) for (const [w, k] of u.wheels) w.rotation.x = (w.rotation.x + gone * k) % (PI * 2);
      }
      u.wasX = p.x; u.wasZ = p.z;
    },
  };
})();
