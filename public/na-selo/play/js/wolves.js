// wolves.js — The wolves' bodies and coats, and how they move
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

// Made the way the horses are (see beastKit in horses.js): smooth tubes with the
// colours painted on, a coat modelled once, legs that follow the ground covered.
// The nose points down +x and the feet are at y 0. Where they go and whom they
// bite is in dad.js.

// back: the saddle and tail tip, body: flanks, pale: belly, cheeks and feet
const WOLF_COATS = [
  { back: 0x3d4148, body: 0x777b80, pale: 0xd8d2c4 },      // grey
  { back: 0x17171b, body: 0x34343a, pale: 0x6a6769 },      // black
  { back: 0x46362a, body: 0x8a6c50, pale: 0xdcc7a4 },      // brown
  { back: 0x6d747c, body: 0xa9adb0, pale: 0xece8de },      // silver
];

const makeWolfMesh = (() => {
  const { sin, cos, PI, abs, min, max } = Math;
  const { V, C, Z, smooth, hide, Tube, weld, ball, thong } = beastKit;
  const glow = new THREE.MeshBasicMaterial({ color: 0xffc23c });      // eyes you can see coming at night

  // rings are [x, y, z, half height, half width], tail end first
  const TRUNK = [[-0.67, 0.80, 0, 0.001, 0.001], [-0.65, 0.80, 0, 0.10, 0.095], [-0.56, 0.79, 0, 0.175, 0.155], [-0.38, 0.78, 0, 0.205, 0.18],
    [-0.14, 0.79, 0, 0.19, 0.17], [0.10, 0.765, 0, 0.235, 0.20], [0.30, 0.765, 0, 0.275, 0.225], [0.47, 0.82, 0, 0.275, 0.225],
    [0.60, 0.91, 0, 0.235, 0.205], [0.71, 1.00, 0, 0.18, 0.17], [0.78, 1.05, 0, 0.02, 0.02]];
  const SKULL = [[-0.15, 0, 0, 0.02, 0.02], [-0.12, 0, 0, 0.12, 0.13], [0, 0.015, 0, 0.17, 0.185], [0.11, 0, 0, 0.15, 0.165],
    [0.19, -0.035, 0, 0.116, 0.126], [0.27, -0.058, 0, 0.096, 0.102], [0.355, -0.068, 0, 0.088, 0.092], [0.415, -0.073, 0, 0.066, 0.072], [0.44, -0.075, 0, 0.01, 0.01]];
  const HEAD_AT = [0.72, 1.06], HEAD_SIZE = 1.12;

  function model(coat) {
    const back = C(coat.back), body = C(coat.body), pale = C(coat.pale), dark = C(0x17130f);
    const parts = [];
    const part = (parent, x, y, z, list) => parts.push({ parent, at: V(x, y, z), geo: weld(list) }) - 1;
    // up is 1 along the spine and -1 under the belly; the edges are ragged, as fur is
    const furAt = (up, p) => {
      const r = up + 0.13 * sin(p.x * 31 + p.y * 9) + 0.07 * sin(p.x * 67 - p.y * 23);
      return body.clone().lerp(back, smooth(0.3, 0.75, r)).lerp(pale, smooth(-0.35, -0.8, r));
    };
    // a tuft from a, by way of b, to a point at c
    const tuft = (a, b, c, w, thick, col, side, tip = col) => {
      const q = new THREE.QuadraticBezierCurve3(a, b, c);
      return new Tube([0.8, 1, 0.78, 0.42, 0.03].map((k, i) => { const p = q.getPoint(i / 4); return [p.x, p.y, p.z, thick * k, w * k]; }), side)
        .build(5, 4, (p, u) => col.clone().lerp(tip, u * u).multiplyScalar(0.96 + 0.06 * u));
    };

    // ---- body and neck in one skin, with a ruff, hackles and a shaggy belly ----
    const trunk = new Tube(TRUNK), skin = [trunk.build(30, 18, (p, u, v) => furAt(cos(v * PI * 2), p))];
    const shag = (u, v, len, w, lift) => {
      const F = trunk.frame(u), a = trunk.at(u, v, -0.02, F), n = trunk.at(u, v, 1, F).sub(trunk.at(u, v, 0, F)).normalize();
      const col = furAt(cos(v * PI * 2), a), end = a.clone().addScaledVector(F.T, -len).addScaledVector(n, lift);
      end.y -= len * 0.3 * abs(sin(v * PI * 2));
      skin.push(tuft(a, a.clone().addScaledVector(F.T, -len * 0.5).addScaledVector(n, lift + 0.012), end, w, 0.016, col, n.clone().cross(F.T).normalize()));
    };
    for (let ring = 0; ring < 5; ring++) for (let i = 0; i < 15; i++) {                    // ruff
      const j = sin(i * 7.3 + ring * 4.1);
      shag(0.92 - ring * 0.062 + 0.012 * j, (i + (ring % 2) / 2 + 0.2 * j) / 15, 0.25 + 0.05 * j, 0.044, 0.018 + 0.01 * j);
    }
    for (let i = 0; i < 9; i++) shag(0.62 - i * 0.062, 0.025 * (i % 2 ? 1 : -1), 0.19, 0.036, 0.016);         // hackles
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) shag(0.62 - i * 0.065, 0.5 + s * 0.055, 0.15, 0.034, 0.03);   // belly
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) shag(0.26 - (i % 2) * 0.07, s * (0.2 + 0.07 * i), 0.17, 0.036, 0.01);   // haunches
    part(-1, 0, 0, 0, skin);

    // ---- head, on a pivot of its own ----
    const skull = new Tube(SKULL, Z, (u, w) => [1, 1 - 0.12 * max(0, -cos(w))]), eyes = [];
    const head = [skull.build(24, 20, (p, u, v) => {
      const up = cos(v * PI * 2), c = furAt(up * 0.8 + 0.12, p);
      c.lerp(pale, smooth(0.25, -0.15, up) * smooth(0.25, 0.45, u));                       // cheeks and jaw
      return c.lerp(back, 0.55 * smooth(0.72, 0.95, up) * smooth(0.3, 0.6, u));             // down the nose
    })];
    head.push(ball(V(0.43, -0.032, 0), 0x17130f, 0.036, 0.034, 0.048));
    for (const s of [-1, 1]) {
      const n = V(0.64, 0.2, s * 0.74).normalize(), eye = skull.at(0.46, s * 0.135, -0.014), turn = [0, s * 0.71, 0];
      const at = (x, y, out) => eye.clone().add(V(x * 0.76, y, -s * x * 0.65)).addScaledVector(n, out);    // x: towards the nose
      head.push(ball(at(0, 0, 0), 0x17130f, 0.056, 0.05, 0.026, turn));
      eyes.push(ball(at(0.002, -0.002, 0.014), 0xffffff, 0.04, 0.036, 0.018, turn));
      head.push(ball(at(0.006, 0, 0.027), 0x17130f, 0.017, 0.023, 0.009, turn));
      head.push(ball(at(0.014, 0.013, 0.034), 0xffffff, 0.008, 0.009, 0.004, turn));
      const b0 = at(-0.058, 0.056, 0), b1 = at(0.056, 0.03, 0.012);                      // a heavy brow, low at the nose
      head.push(thong([b0, b0.clone().lerp(b1, 0.5).add(V(0, 0.014, 0)).addScaledVector(n, 0.006), b1], 0.013, 0.015, 5, back));
      const m0 = skull.at(0.62, s * 0.35, 0.002), m1 = skull.at(0.95, s * 0.34, 0.002);     // mouth, and a fang
      head.push(thong([m0, m0.clone().lerp(m1, 0.5).add(V(0, -0.008, s * 0.002)), m1], 0.006, 0.006, 5, dark));
      const f = skull.at(0.85, s * 0.35, 0.003);
      head.push(new Tube([[f.x, f.y + 0.004, f.z, 0.009, 0.008], [f.x, f.y - 0.018, f.z, 0.006, 0.005], [f.x - 0.004, f.y - 0.036, f.z, 0.001, 0.001]]).build(3, 5, C(0xf4efe4)));
      const E = V(-0.02, 0.14, s * 0.1);                                                   // ear, with a dark hollow
      head.push(new Tube([[E.x, E.y - 0.03, E.z, 0.045, 0.062], [E.x, E.y + 0.05, E.z + s * 0.018, 0.038, 0.06], [E.x + 0.005, E.y + 0.12, E.z + s * 0.028, 0.024, 0.036],
        [E.x + 0.01, E.y + 0.185, E.z + s * 0.03, 0.003, 0.004]]).build(8, 8, (p, u) => body.clone().lerp(back, u)));
      head.push(ball(V(E.x + 0.031, E.y + 0.07, E.z + s * 0.02), body.clone().multiplyScalar(0.35), 0.012, 0.062, 0.032, [0, 0, 0.17]));
      for (let i = 0; i < 5; i++) {                                                        // cheek fur
        const a = skull.at(0.32, s * (0.2 + 0.055 * i), -0.02), low = i / 4;
        head.push(tuft(a, a.clone().add(V(-0.05, -0.03 - 0.02 * low, s * 0.06)), a.clone().add(V(-0.17, -0.07 - 0.06 * low, s * (0.065 - 0.05 * low))), 0.042, 0.02, body, V(0, 1, 0), pale));
      }
    }
    const size = g => g.scale(HEAD_SIZE, HEAD_SIZE, HEAD_SIZE), eyeGeo = size(weld(eyes));
    const headAt = part(0, HEAD_AT[0], HEAD_AT[1], 0, head.map(size));

    // ---- tail: a brush, dark at the tip ----
    const brush = [new Tube([[0.05, 0, 0, 0.03, 0.03], [0, 0, 0, 0.055, 0.055], [-0.14, -0.07, 0, 0.075, 0.075], [-0.28, -0.2, 0, 0.09, 0.088], [-0.4, -0.35, 0, 0.07, 0.068], [-0.49, -0.47, 0, 0.004, 0.004]])
      .build(16, 10, (p, u, v) => furAt(cos(v * PI * 2) * 0.8, p).lerp(back, smooth(0.6, 0.85, u)))];
    for (let i = 0; i < 14; i++) {
      const t = 0.12 + 0.05 * i, w = i * 2.4, a = V(-0.44 * t - 0.02, -0.4 * t * t - 0.05 * t, 0), o = V(0.7 * sin(w) * 0.05, sin(w) * 0.05, cos(w) * 0.055);
      const col = furAt(sin(w) * 0.8, a).lerp(back, smooth(0.55, 0.8, t));
      brush.push(tuft(a.clone().add(o), a.clone().add(o.clone().multiplyScalar(2)).add(V(-0.08, -0.05, 0)), a.clone().add(o.clone().multiplyScalar(1.6)).add(V(-0.18, -0.15, 0)), 0.04, 0.022, col, Z));
    }
    part(0, -0.61, 0.86, 0, brush);

    // ---- legs: near and far fore, then near and far hind, each with a knee ----
    for (const [fore, s] of [[1, 1], [1, -1], [0, 1], [0, -1]]) {
      const top = fore ? 0.70 : 0.74, kx = fore ? -0.015 : -0.11, ky = fore ? 0.33 : 0.32, footX = fore ? 0.03 : 0.045;
      const legCol = (y, front) => body.clone().lerp(pale, smooth(0.62, 0.3, y)).lerp(back, 0.5 * front * smooth(0.12, 0.3, y));
      const upper = fore
        ? [[0, 0.09, 0, 0.03, 0.02], [0, 0.03, 0, 0.115, 0.075], [0, -0.1, 0, 0.105, 0.078], [0, -0.22, 0, 0.068, 0.056], [-0.012, -0.34, 0, 0.05, 0.045], [-0.015, -0.41, 0, 0.012, 0.012]]
        : [[0.02, 0.1, 0, 0.03, 0.02], [0.02, 0.03, 0, 0.16, 0.085], [0.025, -0.1, 0, 0.15, 0.09], [0, -0.23, 0, 0.09, 0.066], [-0.07, -0.35, 0, 0.055, 0.045], [-0.11, -0.42, 0, 0.046, 0.04], [-0.115, -0.46, 0, 0.012, 0.012]];
      const lower = [[0, 0.05, 0, 0.012, 0.012], [0, 0.02, 0, 0.049, 0.044], [0.003, -0.08, 0, 0.042, 0.038], [0.012, -0.2, 0, 0.039, 0.037], [footX - 0.01, -ky + 0.06, 0, 0.045, 0.044], [footX, -ky + 0.03, 0, 0.012, 0.012]];
      const hip = part(0, fore ? 0.36 : -0.45, top, s * 0.125, [new Tube(upper).build(12, 10, (p, u, v) => legCol(p.y + top, 0))]);
      const low = [new Tube(lower).build(10, 9, (p, u, v) => legCol(p.y + ky, max(0, cos(v * PI * 2))))], foot = legCol(0, 0);
      low.push(ball(V(footX + 0.015, -ky + 0.036, 0), foot, 0.075, 0.036, 0.06));
      for (let i = -1; i <= 1; i++) {
        const z = i * 0.036, x = footX + 0.075 - abs(i) * 0.014;
        low.push(ball(V(x, -ky + 0.027, z), foot, 0.034, 0.027, 0.021), ball(V(x + 0.032, -ky + 0.016, z), dark, 0.014, 0.008, 0.007));
      }
      part(hip, kx, ky - top, 0, low);
    }

    // the whole wolf standing still, for when it is too far off to see it breathe
    const spot = [];
    parts.forEach((p, i) => { spot[i] = p.at.clone(); if (p.parent >= 0) spot[i].add(spot[p.parent]); });
    return { parts, eyeGeo, headAt, eyeSpot: spot[headAt], whole: weld(parts.map((p, i) => p.geo.clone().translate(spot[i].x, spot[i].y, spot[i].z))) };
  }

  const models = new Map();
  return n => {
    const kind = n % WOLF_COATS.length;
    if (!models.has(kind)) models.set(kind, model(WOLF_COATS[kind]));
    const { parts, eyeGeo, headAt, eyeSpot, whole } = models.get(kind), g = new THREE.Group();
    const mesh = geo => { const m = new THREE.Mesh(geo, hide); m.castShadow = m.receiveShadow = true; return m; };
    const joint = parts.map(p => { const m = mesh(p.geo); m.position.copy(p.at); return m; });
    parts.forEach((p, i) => (p.parent < 0 ? g : joint[p.parent]).add(joint[i]));
    const still = mesh(whole), [root, head, tail, ...l] = joint, far = new THREE.Mesh(eyeGeo, glow);
    joint[headAt].add(new THREE.Mesh(eyeGeo, glow));
    far.position.copy(eyeSpot);
    still.add(far);
    still.visible = false;
    g.add(still);
    g.userData.wolf = { root, still, head, tail, legs: [0, 2, 4, 6].map(i => ({ hip: l[i], knee: l[i + 1] })),
                        x: null, z: 0, ground: 0, speed: 0, step: Math.random() * 6, hunt: 0, t: Math.random() * 20 };
    return g;
  };
})();

// Stand a wolf at (x, z). Like the horses, its legs follow however far it has
// really gone, so one held up at a fence stands there instead of running on the spot.
const WOLF_TROT = [0, Math.PI, Math.PI, 0], WOLF_RUN = [0, 0.6, Math.PI, Math.PI + 0.6];
function placeWolf(g, x, z, yaw, hunting, dt) {
  const { sin, cos, min, max, hypot } = Math, w = g.userData.wolf;
  const gone = w.x === null ? 0 : hypot(x - w.x, z - w.z);
  w.x = x; w.z = z;
  if (gone > 0 || !w.laid) {                      // up and down kerbs in one quick smooth step
    const lie = groundHeightAt(x, z, 0);
    w.ground += (lie - w.ground) * (w.laid === undefined || gone > 2 ? 1 : min(1, dt * 14));
    w.laid = Math.abs(lie - w.ground) < 0.001;
  }
  g.position.set(x, w.ground, z);
  g.rotation.y = yaw - Math.PI / 2;               // the model's nose is +x, travel is +z
  if (!(dt > 0)) return;
  w.speed += ((gone > 2 ? 0 : gone / dt) - w.speed) * min(1, dt * 8);
  w.hunt += ((hunting ? 1 : 0) - w.hunt) * min(1, dt * 5);
  const pace = min(8, w.speed), near = [22, 16, 10, 6][GFX.level];
  const far = pace < 0.05 && w.hunt < 0.05 && hypot(x - camera.position.x, z - camera.position.z) > near;
  if (w.still.visible !== far) { w.still.visible = far; w.root.visible = !far; }
  if (far) return;
  w.t += dt;
  const go = min(1, pace / 1.2), run = max(0, min(1, (pace - 3.8) / 1.4)), reach = 0.3 + 0.32 * min(1, pace / 5.6);
  if (pace > 0.05) w.step += (3 + 2.4 * pace) * dt;
  const s = w.step;
  w.legs.forEach((leg, i) => {
    const a = s + WOLF_TROT[i] + (WOLF_RUN[i] - WOLF_TROT[i]) * run, fore = i < 2;
    leg.hip.rotation.z = go * sin(a) * reach;
    leg.knee.rotation.z = -(fore ? 1 : 0.7) * go * max(0, cos(a)) * (0.8 + 0.4 * run);
  });
  w.root.position.y = go * (0.012 * sin(s * 2) * (1 - run) + 0.04 * sin(s + 0.6) * run);
  w.root.rotation.z = go * run * 0.06 * sin(s + 1.6);
  // head low and tail out behind on the hunt, easy the rest of the time
  w.head.rotation.z = -0.1 * w.hunt + go * 0.05 * sin(s * (2 - run)) + (1 - go) * 0.05 * sin(w.t * 0.9);
  w.head.position.y = 1.06 - 0.09 * w.hunt;
  w.head.rotation.y = (1 - go) * (1 - w.hunt) * 0.35 * sin(w.t * 0.5);
  w.tail.rotation.z = -0.25 * go - 0.35 * w.hunt + 0.08 * go * sin(s);
  w.tail.rotation.y = 0.14 * sin(w.t * (1.5 + 2 * go));
}
