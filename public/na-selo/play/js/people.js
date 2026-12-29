// people.js — Everybody's body: villagers, players and AI opponents
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

// Round, big-headed storybook people, 1.9 m to the top of the hair. A body is modelled from many small shapes, then
// welded into five meshes (the body, two legs, two arms) that share one
// material, with the colours painted on the corners. So a person costs five
// draws however much they are wearing.
//
// What the rest of the game relies on: faces look down +z, feet are at y 0, hips
// at 0.72, and legs[] and arms[] are [left, right] pivots that hang straight down
// at rest, with the fist about 0.57 below the shoulder.
const BODY = {
  hipY: 0.72, hipX: 0.118, leg: 0.1, shoe: 0.115,
  torso: 0.6, deep: 0.86, sides: [[0, 0.215], [0.3, 0.235], [0.7, 0.215], [0.9, 0.165], [1, 0.09]],
  shoulderX: 0.215, shoulderY: 0.53, splay: 0.22, arm: 0.072, hand: 0.076,
  headY: 0.872, head: 0.325, hx: 1.06, hy: 0.95, hz: 0.98,
};
// A rider: how high the model stands to sit on the saddle, and how far each leg
// swings out to come down outside the horse
const SADDLE_Y = 1.18, ASTRIDE = 0.95;
const bodyMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const bodyBalls = new Map();    // unit spheres, shared while modelling
function bodyBall(n) {
  if (!bodyBalls.has(n)) bodyBalls.set(n, new THREE.SphereGeometry(1, n, Math.max(4, Math.round(n * 0.65))));
  return bodyBalls.get(n);
}

// Weld everything inside `part` into one mesh. Pivots inside it stay separate.
function weldBody(part) {
  part.updateMatrixWorld(true);
  const inv = part.matrixWorld.clone().invert(), list = [];
  const walk = o => { for (const c of o.children) if (!c.userData.pivot) { if (c.isMesh) list.push(c); walk(c); } };
  walk(part);
  let nv = 0, ni = 0;
  for (const m of list) { nv += m.geometry.attributes.position.count; ni += m.geometry.index.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = new Uint16Array(ni);
  const v = new THREE.Vector3(), mx = new THREE.Matrix4(), nm = new THREE.Matrix3();
  let at = 0, ii = 0;
  for (const m of list) {
    const p = m.geometry.attributes.position, n = m.geometry.attributes.normal, ix = m.geometry.index;
    mx.multiplyMatrices(inv, m.matrixWorld);
    nm.getNormalMatrix(mx);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(mx).toArray(P, (at + i) * 3);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(N, (at + i) * 3);
      m.userData.col.toArray(C, (at + i) * 3);
    }
    for (let i = 0; i < ix.count; i++) I[ii++] = at + ix.getX(i);
    at += p.count;
  }
  for (const c of [...part.children]) if (!c.userData.pivot) part.remove(c);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setIndex(new THREE.BufferAttribute(I, 1));
  const mesh = new THREE.Mesh(g, bodyMat);
  mesh.castShadow = true;
  part.add(mesh);
  return mesh;
}

// look: { skin, shirt, pants, hair, eye, style, wear, hat, hatColor, beard, tache, lashes, hold }
//   wear  'shirt' | 'dress' | 'apron' | 'dungarees'
//   hat   'chef' | 'straw' | 'cap'          hold  'loaf' | 'basket' | 'rake'
//   outfit  players only: what they picked at the outfit shop (see OUTFITS in outfits.js)
//   plain   a shop dummy: no face
function makePerson(look) {
  const cut = OUTFITS.find(o => o.id === look.outfit) || {};
  const B = BODY, R = B.head, { hat, hold, style = 'short' } = look, wear = cut.wear || look.wear || 'shirt';
  const paint = c => (c && c.isColor ? c : new THREE.Color(c));
  const skin = paint(look.skin), shirt = paint(look.shirt), pants = paint(look.pants), hair = paint(look.hair);
  const cream = paint(0xf6eedc), gold = paint(0xd9a03c), leather = paint(0x4a2f1c);
  const blush = skin.clone().lerp(paint(0xe0503c), 0.32), nose = skin.clone().lerp(paint(0xd86a50), 0.18);
  const dress = wear === 'dress', top = cut.top ? { cream, skin }[cut.top] : dress ? cream : shirt;
  const soft = look.lashes || (dress && !look.outfit);            // clothes from the shop leave a player's face alone
  const trim = look.outfit ? pants : gold;
  const legwear = cut.legs || (dress ? 'bare' : 'long'), sleeve = cut.sleeve || (wear === 'apron' ? 'rolled' : 'long');

  const node = (par, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); par.add(g); return g; };
  const put = (geo, col, par, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Mesh(geo, bodyMat);
    m.userData.col = paint(col);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    par.add(m);
    return m;
  };
  const ball = (r, col, par, x, y, z, sx = 1, sy = 1, sz = 1) =>
    put(bodyBall(r > 0.2 ? 18 : r > 0.09 ? 12 : r > 0.035 ? 9 : 6), col, par, x, y, z, r * sx, r * sy, r * sz);
  const tube = (r0, r1, len, col, par, y = 0) => {       // round-ended, hanging down from y
    const p = [];
    for (let i = 0; i <= 3; i++) { const a = Math.PI / 2 * (1 - i / 3); p.push(new THREE.Vector2(Math.max(1e-4, r1 * Math.cos(a)), y - len - r1 * Math.sin(a) * 0.9)); }
    for (let i = 3; i >= 0; i--) { const a = Math.PI / 2 * (1 - i / 3); p.push(new THREE.Vector2(Math.max(1e-4, r0 * Math.cos(a)), y + r0 * Math.sin(a) * 0.9)); }
    return put(new THREE.LatheGeometry(p, 10), col, par);
  };

  const group = new THREE.Group();
  const body = node(group);
  body.userData.pivot = true;
  const trunk = node(body, 0, B.hipY, 0);
  // a player's skirt or coat tails come off to sit down, so they are a mesh of their own
  const hang = look.outfit ? node(group, 0, B.hipY, 0) : trunk;
  if (look.outfit) hang.userData.pivot = true;

  // ---- the trunk, and clothes wrapped round it ----
  const belly = wear === 'apron' ? 0.05 : 0;
  const girth = y => {
    const k = B.sides;
    let r = k[k.length - 1][1];
    for (let i = 1; i < k.length; i++) if (y <= k[i][0]) {
      const t = (y - k[i - 1][0]) / (k[i][0] - k[i - 1][0]);
      r = k[i - 1][1] + (k[i][1] - k[i - 1][1]) * t * t * (3 - 2 * t);
      break;
    }
    return r + belly * Math.max(0, 1 - ((y - 0.35) / 0.45) ** 2);
  };
  const turn = (pts, col, from = -Math.PI, arc = Math.PI * 2, par = trunk) => {
    const m = put(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(1e-4, p[0]), p[1])),
                                          Math.max(3, Math.round(18 * arc / (Math.PI * 2))), from, arc), col, par);
    m.scale.z = B.deep;
    return m;
  };
  const wrap = (y0, y1, out, col, from, arc, closed) => {
    const pts = closed ? [[0, y0 * B.torso]] : [], n = Math.max(1, Math.round((y1 - y0) * 9));
    for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n; pts.push([girth(y) + out, y * B.torso]); }
    return turn(pts, col, from, arc);
  };
  wrap(0, 1, 0, top, undefined, undefined, true);
  if (cut.top !== 'skin') wrap(0.93, 1, 0.018, dress ? trim : wear === 'apron' ? cream : top);
  // under a player's skirt the hips match it, as they show when it comes off to sit or ride
  const hips = cut.skirt === 'shirt' ? shirt : pants;
  if (dress && cut.skirt) wrap(-0.04, 0.35, 0.008, hips, undefined, undefined, true);
  if (!dress) { wrap(-0.04, 0.2, 0.008, hips, undefined, undefined, true); if (!cut.noBelt) wrap(0.17, 0.23, 0.014, leather); }
  if (dress) {
    const H = B.hipY, w = 0.37, fall = t => w + (girth(0.1) - w) * t;
    turn([[w, -H * 0.66], [w * 1.02, -H * 0.62], [fall(0.3), -H * 0.35], [fall(0.68), -H * 0.08],
          [girth(0.2) + 0.02, 0.2 * B.torso], [girth(0.36) + 0.012, 0.36 * B.torso]], shirt, undefined, undefined, hang);
    turn([[w + 0.013, -H * 0.605], [w * 0.985 + 0.013, -H * 0.54]], trim, undefined, undefined, hang);
    wrap(0.33, 0.4, 0.02, trim);
    wrap(0.4, 0.86, 0.014, shirt.clone().multiplyScalar(0.55), 0.42, Math.PI * 2 - 0.84);
  }
  if (wear === 'apron') {
    wrap(0.25, 0.8, 0.02, cream, -0.6, 1.2);
    wrap(0.25, 0.32, 0.026, 0xe0d2b0);
    turn([[girth(0.1) + 0.065, -B.hipY * 0.42], [girth(0.1) + 0.05, -B.hipY * 0.15],
          [girth(0.12) + 0.03, 0.1 * B.torso], [girth(0.28) + 0.022, 0.28 * B.torso]], cream, -0.85, 1.7);
  }
  if (wear === 'dungarees') {
    wrap(0.15, 0.45, 0.016, pants);
    wrap(0.15, 0.68, 0.02, pants, -0.62, 1.24);
    for (const a of [-0.55, 0.33]) wrap(0.62, 0.95, 0.02, pants, a, 0.22);
    for (const a of [Math.PI - 0.55, Math.PI + 0.33]) wrap(0.42, 0.95, 0.018, pants, a, 0.22);
    for (const s of [-1, 1]) {
      const r = girth(0.64) + 0.03;
      ball(0.02, gold, trunk, Math.sin(s * 0.45) * r, 0.64 * B.torso, Math.cos(0.45) * r * B.deep, 1, 1, 0.6);
    }
  }

  if (cut.trim) cut.trim({ B, shirt, pants, skin, cream, gold, leather, paint, trunk, hang, node, put, ball, turn, wrap, girth });

  // ---- legs ----
  const legs = [], arms = [];
  for (const s of [-1, 1]) {
    const hip = node(group, s * B.hipX, B.hipY, 0), len = B.hipY - B.shoe * 0.6;
    hip.userData.pivot = true;
    tube(B.leg, B.leg * 0.76, len - B.shoe * 0.5, legwear === 'long' ? pants : skin, hip);
    if (legwear !== 'long' && look.outfit) tube(B.leg * 1.16, B.leg * 1.22, legwear === 'shorts' ? 0.27 : 0.18, cut.skirt === 'shirt' ? shirt : pants, hip);
    if (cut.socks) tube(B.leg * 0.9, B.leg * 0.86, 0.2, shirt, hip, -len + 0.27);
    if (legwear === 'long' && !cut.shoe) tube(B.leg * 0.88, B.leg * 0.92, B.shoe * 0.7, 0x5a3a22, hip, -len + B.shoe * 1.2);
    ball(B.shoe, cut.shoe || (dress ? 0x6a2a22 : leather), hip, 0, -len + B.shoe * 0.1, B.shoe * 0.45, 0.85, 0.62, 1.5);
    legs.push(hip);
  }

  // ---- arms ----
  for (const s of [-1, 1]) {
    const socket = node(group, s * B.shoulderX, B.hipY + B.shoulderY, 0);   // leans the arm out past the hips
    socket.userData.pivot = true;
    socket.rotation.z = s * B.splay;
    const arm = node(socket);
    arm.userData.pivot = true;
    const carries = hold && s > 0;
    const upper = sleeve === 'none' || sleeve === 'puff' ? skin : cut.sleeveCol === 'shirt' ? shirt : top;
    const lower = sleeve === 'long' ? upper : skin;
    tube(B.arm * 1.12, B.arm * 0.95, 0.275, sleeve === 'short' ? skin : upper, arm);
    if (sleeve === 'short') tube(B.arm * 1.24, B.arm * 1.3, 0.13, upper, arm);
    if (sleeve === 'puff') ball(B.arm * 1.75, shirt, arm, 0, -0.03, 0, 1, 0.95, 1);
    const elbow = node(arm, 0, -0.275, 0);
    if (carries) elbow.rotation.x = hold === 'basket' ? -1.25 : -1.45;
    tube(B.arm * 0.9, B.arm * 0.75, 0.24, lower, elbow);
    if (sleeve === 'rolled') tube(B.arm * 1.08, B.arm * 1.08, 0.04, top, elbow);
    else if (sleeve === 'long') tube(B.arm * 0.92, B.arm * 0.92, 0.025, dress ? trim : upper, elbow, -0.21);
    if (cut.arm) cut.arm({ B, shirt, pants, cream, paint, arm, elbow, put, tube, ball, s });
    const fist = node(elbow, 0, -0.293, 0);
    ball(B.hand, skin, fist, 0, 0, 0, 0.8, 1.1, 0.95);
    ball(B.hand * 0.42, skin, fist, -s * B.hand * 0.6, B.hand * 0.2, B.hand * 0.5, 0.9, 1.4, 0.9);
    if (carries) {
      group.updateMatrixWorld(true);
      const it = node(fist), y = fist.getWorldPosition(new THREE.Vector3()).y;
      it.quaternion.copy(fist.getWorldQuaternion(new THREE.Quaternion()).invert());   // things hang level
      bodyProp(hold, it, put, ball, y);
    }
    arms.push(arm);
  }

  // ---- the head ----
  const head = node(trunk, 0, B.headY, 0), hx = R * B.hx, hy = R * B.hy, hz = R * B.hz;
  tube(0.085, 0.085, 0.04, skin, trunk, B.torso);
  const skull = new THREE.SphereGeometry(1, 20, 15), sp = skull.attributes.position;
  const jaw = y => (y < 0 ? 1 - 0.1 * (-y) ** 1.5 : 1);           // a slightly narrower chin
  for (let i = 0; i < sp.count; i++) sp.setX(i, sp.getX(i) * jaw(sp.getY(i)));
  put(skull, skin, head, 0, 0, 0, hx, hy, hz);
  // a spot on the face, turned to look straight out of it
  const face = (across, up, out = 0) => {
    const n = node(head, Math.sin(across) * Math.cos(up) * hx * jaw(Math.sin(up)) * (1 + out),
                   Math.sin(up) * hy * (1 + out), Math.cos(across) * Math.cos(up) * hz * (1 + out));
    n.rotation.set(-up * 0.8, across, 0, 'YXZ');
    return n;
  };
  if (!look.plain) {
  const brows = look.brows || (hair.getHSL({}).l > 0.6 ? hair.clone().multiplyScalar(0.8) : hair);
  const er = R * 0.125, iris = paint(look.eye || 0x3a2416).clone();
  for (const s of [-1, 1]) {
    const e = face(s * 0.42, -0.05);
    ball(er, 0x1e1612, e, 0, 0, 0, 0.78, 1.15, 0.45);
    ball(er * 0.62, iris, e, 0, -er * 0.36, er * 0.25, 0.85, 0.9, 0.42);   // your eye colour, low in the dark of the eye
    ball(er * 0.3, 0xffffff, e, -er * 0.2, er * 0.45, er * 0.4, 1, 1, 0.5);
    if (soft) for (const k of [0, 1]) {
      const l = put(new THREE.CapsuleGeometry(er * 0.09, er * 0.5, 1, 5), 0x1e1612, e, s * er * (0.8 + k * 0.08), er * (0.72 - k * 0.42), er * 0.1);
      l.rotation.z = -s * (0.75 + k * 0.4);
    }
    const b = put(new THREE.CapsuleGeometry(R * 0.035, R * 0.2, 2, 6), brows, face(s * 0.43, 0.25, 0.02));
    b.scale.z = 0.7;
    b.rotation.z = Math.PI / 2 - s * 0.13;
    ball(R * 0.2, skin, head, s * hx * 0.97, -R * 0.04, -R * 0.03, 0.42, 0.95, 0.7);   // ear
    ball(R * 0.17, blush, face(s * 0.72, -0.2, -0.012), 0, 0, 0, 1, 0.75, 0.18);
  }
  ball(R * 0.1, nose, face(0, -0.09, -0.02), 0, -R * 0.03, R * 0.035, 1, 0.85, 0.9);
  if (!look.beard) {
    const w = look.tache ? 0.17 : 0.2, m = put(new THREE.TorusGeometry(R * w, R * 0.026, 5, 9, Math.PI * 0.72),
      soft ? 0xa03038 : 0x7a2f28, face(0, look.tache ? -0.56 : -0.5, 0.005), 0, R * w * 0.8, 0);
    m.rotation.z = Math.PI * 1.14;
  }
  if (look.tache || look.beard) for (const s of [-1, 1])
    ball(R * 0.21, hair, face(s * 0.2, -0.3, 0.03), 0, 0, 0, 1.25, 0.5, 0.6).rotation.z = -s * 0.28;
  if (look.beard) {
    ball(R * 0.62, hair, head, 0, -hy * 0.78, hz * 0.42, 1.05, 0.95, 0.72);
    ball(R * 0.36, hair, head, 0, -hy * 1.28, hz * 0.5, 0.95, 1, 0.7);
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) {      // down the jaw, from the ear to the beard
      const t = i / 7;
      ball(R * (0.17 + t * 0.15), hair, face(s * (1.38 - t * t * 0.45), 0.04 - t * 0.74, -0.01), 0, 0, 0, 1, 1.1, 0.42);
    }
  }
  }
  let crown = B.hipY + B.headY + hy * 1.07;
  crown = Math.max(crown, bodyHair(hat && !['bob', 'long', 'braid', 'bald'].includes(style) ? 'short' : style,
    style === 'buzz' ? hair.clone().lerp(skin, 0.35) : hair, head, put, ball, face, !!hat, soft));
  if (hat) crown = Math.max(crown, bodyHat(hat, paint(look.hatColor || (hat === 'straw' ? 0xe0bd6a : 0xf6eedc)), head, put, ball));

  const skirt = hang !== trunk && hang.children.length ? hang : null;
  for (const part of [body, ...legs, ...arms, ...(skirt ? [skirt] : [])]) weldBody(part);
  return { group, legs, arms, skirt, top: crown,
           stride: cut.stride || (legwear === 'bare' || wear === 'apron' ? 0.6 : 1),      // long clothes, shorter steps
           carries: !!hold };
}

// The hair, in head space. The dome is tipped back, so it is high at the brow
// and low at the nape and never crosses the face. Returns how high it reaches.
function bodyHair(style, col, head, put, ball, face, hatted, fringe) {
  const R = BODY.head, hx = R * BODY.hx, hy = R * BODY.hy, hz = R * BODY.hz, base = BODY.hipY + BODY.headY;
  const dome = (reach, tip, out = 1.07) => {
    const m = put(new THREE.SphereGeometry(1, 20, 9, 0, Math.PI * 2, 0, Math.PI * reach), col, head, 0, R * 0.02, -R * 0.03, hx * out, hy * out, hz * out);
    m.rotation.x = -tip;
  };
  const pair = f => { f(-1); f(1); };
  const parted = () => pair(s => {
    if (!hatted) ball(R * 0.5, col, head, s * hx * 0.42, hy * 0.74, hz * 0.5, 1, 0.5, 0.62).rotation.set(0.55, s * 0.3, -s * 0.62);
    ball(R * 0.3, col, head, s * hx * 0.93, R * 0.05, R * 0.02, 0.5, 1.5, 0.85);
  });
  const chain = (n, r0, r1, at) => { for (let i = 0; i < n; i++) { const t = i / (n - 1); ball(r0 + (r1 - r0) * t, col, head, ...at(t, i)); } };
  if (style === 'bald') return 0;
  if (style === 'mohawk') {
    for (let i = 0; i < 9; i++) {
      const a = -0.72 + i * 0.27;      // front to back over the top, one solid crest
      ball(R * (0.34 - Math.abs(i - 3.5) * 0.02), col, head, 0, Math.cos(a) * hy * 1.04, -Math.sin(a) * hz * 1.0, 0.4, 1.25, 1.1).rotation.x = -a;
    }
    return base + hy * 1.4;
  }
  if (style === 'afro') {
    dome(0.53, 0.62, 1.1);
    for (const [x, y, z, r] of [[0, 1.12, -0.1, 0.62], [-0.62, 0.86, 0, 0.56], [0.62, 0.86, 0, 0.56], [-0.34, 1.0, 0.44, 0.42], [0.34, 1.0, 0.44, 0.42],
                                [-1.02, 0.3, -0.22, 0.5], [1.02, 0.3, -0.22, 0.5], [0, 0.72, -0.8, 0.62], [-0.6, 0.1, -0.82, 0.5], [0.6, 0.1, -0.82, 0.5]])
      ball(R * r, col, head, x * R, y * R, z * R);
    return base + R * 1.74;
  }
  if (style === 'buzz') { dome(0.53, 0.62, 1.025); return 0; }
  if (style === 'bowl') {
    dome(0.53, 0.47, 1.12);
    pair(s => ball(R * 0.36, col, head, s * hx * 0.86, R * 0.02, -R * 0.12, 0.65, 1.1, 1.5));
    ball(R * 0.8, col, head, 0, -R * 0.08, -hz * 0.42, 1.2, 0.72, 0.85);
    return 0;
  }
  if (style === 'curly') {                 // small tight curls all over, down to the ears
    dome(0.53, 0.62, 1.08);
    for (let ring = 0; ring < 4; ring++) {
      const n = [5, 9, 11, 9][ring], down = [0.35, 0.8, 1.22, 1.62][ring];
      for (let i = 0; i < n; i++) {
        const a = (i + ring * 0.5) / n * Math.PI * 2, z = Math.cos(a) * Math.sin(down);
        if (ring > 1 && z > (ring > 2 ? 0.1 : 0.45)) continue;          // keep clear of the face
        ball(R * 0.25, col, head, Math.sin(a) * Math.sin(down) * hx * 1.08, Math.cos(down) * hy * 1.1, (z - 0.08) * hz * 1.08);
      }
    }
    return base + R * 1.3;
  }
  dome(0.53, 0.62);
  if (style === 'spiky') {
    for (const [x, y, z, h] of [[0, 1, 0.42, 0.62], [-0.42, 0.92, 0.3, 0.55], [0.42, 0.92, 0.3, 0.55], [-0.2, 1.04, 0, 0.68], [0.24, 1.04, -0.05, 0.66],
                                [-0.68, 0.72, -0.05, 0.5], [0.68, 0.72, -0.05, 0.5], [-0.4, 0.9, -0.42, 0.58], [0.4, 0.9, -0.42, 0.58], [0, 0.88, -0.58, 0.58],
                                [-0.62, 0.42, -0.62, 0.48], [0.62, 0.42, -0.62, 0.48], [0, 0.42, -0.95, 0.5]]) {
      const out = new THREE.Vector3(x * 0.9, y, z).normalize();
      const m = put(new THREE.ConeGeometry(R * 0.23, R * h, 8), col, head, out.x * hx * 1.14, out.y * hy * 1.14, out.z * hz * 1.14);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), out);
    }
    return base + R * 1.42;
  }
  if (style === 'bob') {
    parted();
    pair(s => ball(R * 0.42, col, head, s * hx * 0.9, -R * 0.3, -R * 0.16, 0.6, 1.5, 1.05));
    ball(R * 0.8, col, head, 0, -R * 0.3, -hz * 0.5, 1.2, 0.95, 0.78);
  } else if (style === 'long') {
    parted();
    pair(s => ball(R * 0.42, col, head, s * hx * 0.88, -R * 0.62, -R * 0.24, 0.6, 2.1, 0.95));
    ball(R * 0.8, col, head, 0, -R * 0.75, -hz * 0.72, 1.15, 1.75, 0.55);
  } else if (style === 'ponytail') {
    if (fringe) parted();
    ball(R * 0.17, 0xd9a03c, head, 0, R * 0.32, -hz * 1.12, 1, 1, 0.7);
    chain(5, R * 0.27, R * 0.13, t => [0, R * (0.3 - t * 1.5), -hz * (1.32 + Math.sin(t * 2.6) * 0.16), 1, 1.35, 0.9]);
  } else if (style === 'bun') {
    if (fringe) parted();
    if (!hatted) { ball(R * 0.42, col, head, 0, hy * 1.24, -R * 0.2); return base + hy * 1.24 + R * 0.42; }
  } else if (style === 'pigtails') {
    parted();
    pair(s => {
      ball(R * 0.15, 0xe8604a, head, s * hx * 1.08, -R * 0.12, -R * 0.12);
      chain(4, R * 0.24, R * 0.13, t => [s * (hx * 1.16 + Math.sin(t * 2.6) * R * 0.12), -R * (0.3 + t * 0.85), -R * 0.12, 0.95, 1.25, 0.95]);
    });
  } else if (style === 'waves') {          // loose and full, past the shoulders, in three soft swells
    parted();
    pair(s => {
      ball(R * 0.46, col, head, s * hx * 0.86, -R * 0.12, -R * 0.24, 0.66, 1.3, 1);
      ball(R * 0.46, col, head, s * hx * 0.95, -R * 0.72, -R * 0.3, 0.66, 1.2, 0.95);
      ball(R * 0.42, col, head, s * hx * 0.84, -R * 1.3, -R * 0.34, 0.7, 1.15, 0.9).rotation.z = -s * 0.25;
    });
    ball(R * 0.9, col, head, 0, -R * 0.25, -hz * 0.55, 1.12, 1, 0.72);
    ball(R * 0.9, col, head, 0, -R * 0.85, -hz * 0.68, 1.16, 0.95, 0.52);
    ball(R * 0.8, col, head, 0, -R * 1.4, -hz * 0.66, 1.12, 0.75, 0.5);
  } else if (style === 'twinbraids') {
    parted();
    pair(s => {
      ball(R * 0.34, col, head, s * hx * 0.82, -R * 0.24, -R * 0.2, 0.7, 1.1, 1);
      chain(6, R * 0.22, R * 0.13, (t, i) => [s * R * (0.84 + 0.12 * Math.sin(t * Math.PI * 0.6)), -R * (0.62 + i * 0.28), R * (-0.1 + 0.68 * Math.min(1, t * 1.8)), 1.1, 0.95, 1]);
      ball(R * 0.12, 0x3c8ac8, head, s * R * 0.95, -R * 2.24, R * 0.58);
      ball(R * 0.13, col, head, s * R * 0.95, -R * 2.4, R * 0.58, 0.8, 1.4, 0.8);
    });
  } else if (style === 'spacebuns') {
    parted();
    pair(s => {
      ball(R * 0.38, col, head, s * hx * 0.66, hy * 1.04, -R * 0.12);
      ball(R * 0.27, 0xc87ab0, head, s * hx * 0.57, hy * 0.88, -R * 0.1, 1.1, 0.7, 1.1);
    });
    return base + hy * 1.04 + R * 0.36;
  } else if (style === 'quiff') {          // short at the sides, swept up at the front
    ball(R * 0.62, col, head, R * 0.05, hy * 0.88, hz * 0.5, 1.22, 0.6, 0.78).rotation.set(-0.45, 0, 0.12);
    ball(R * 0.8, col, head, 0, hy * 0.8, hz * 0.05, 1.05, 0.5, 1).rotation.x = -0.12;
    pair(s => ball(R * 0.16, col, head, s * hx * 0.95, R * 0.12, R * 0.12, 0.4, 1.5, 0.8));
    return base + R * 1.3;
  } else if (style === 'mullet') {         // business at the front, party at the back
    pair(s => ball(R * 0.16, col, head, s * hx * 0.95, R * 0.12, R * 0.12, 0.4, 1.5, 0.8));
    ball(R * 0.6, col, head, 0, hy * 0.86, hz * 0.34, 1.1, 0.42, 0.75).rotation.x = 0.35;
    ball(R * 0.74, col, head, 0, -R * 0.35, -hz * 0.6, 1.05, 0.95, 0.68);
    ball(R * 0.6, col, head, 0, -R * 0.95, -hz * 0.8, 1.08, 1, 0.42);
    for (const x of [-0.44, -0.15, 0.15, 0.44]) ball(R * 0.22, col, head, x * R, -R * 1.42, -hz * 0.82, 0.85, 1.4, 0.7);
  } else if (style === 'locs') {           // a curtain of locs round the sides and back
    for (let i = 0; i < 13; i++) {
      const a = Math.PI * (0.5 + i / 12), long = R * (1.15 + (i % 2) * 0.18);
      const m = put(new THREE.CapsuleGeometry(R * 0.115, long, 2, 7), col, head, Math.sin(a) * hx * 1.04, R * 0.2 - long / 2, Math.cos(a) * hz * 1.02 - R * 0.06);
      m.rotation.set(-Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1);
      if (i % 4 === 2) ball(R * 0.14, 0xd9a03c, head, Math.sin(a) * hx * 1.1, R * 0.2 - long * 0.85, Math.cos(a) * hz * 1.08 - R * 0.06, 1, 0.7, 1);
    }
    for (const x of [-0.6, -0.3, 0, 0.3, 0.6]) {                          // and laid back over the top
      const r = R * 1.06 * Math.sqrt(1 - (x * 0.8) ** 2), end = Math.PI * 0.84;     // as far as the hairline, hugging the head
      const m = put(new THREE.TorusGeometry(r, R * 0.1, 5, 12, end - Math.PI * 0.3), col, head, x * R * 0.9, R * 0.02, -R * 0.04);
      m.rotation.set(0, Math.PI / 2, 0);
      m.rotation.order = 'YXZ';
      m.rotation.z = Math.PI * 0.3;
      ball(R * 0.1, col, head, x * R * 0.9, R * 0.02 + Math.sin(end) * r, -R * 0.04 - Math.cos(end) * r);
    }
  } else if (style === 'braid') {
    parted();
    ball(R * 0.62, col, head, 0, -R * 0.25, -hz * 0.62, 1.15, 1, 0.7);
    chain(7, R * 0.24, R * 0.13, (t, i) => [-R * (0.75 + 0.3 * Math.sin(t * Math.PI * 0.6)), -R * (0.62 + i * 0.3), R * (-0.15 + 0.77 * Math.min(1, t * 1.8)), 1.1, 0.95, 1]);
    ball(R * 0.13, 0xd9a03c, head, -R * 1.02, -R * 2.68, R * 0.62);
    ball(R * 0.14, col, head, -R * 1.02, -R * 2.84, R * 0.62, 0.8, 1.4, 0.8);
    if (!hatted) {
      const f = face(-0.85, 0.62, 0.12);
      for (let i = 0; i < 5; i++) ball(R * 0.1, 0xe8604a, f, Math.cos(i * 1.257) * R * 0.12, Math.sin(i * 1.257) * R * 0.12, 0, 1, 1, 0.5);
      ball(R * 0.08, 0xf4d060, f, 0, 0, R * 0.04);
    }
  } else {                                 // 'short': sideburns
    if (fringe) parted();
    else pair(s => ball(R * 0.16, col, head, s * hx * 0.95, R * 0.12, R * 0.12, 0.4, 1.5, 0.8));
  }
  return 0;
}

function bodyHat(kind, col, head, put, ball) {
  const R = BODY.head, hx = R * BODY.hx, hy = R * BODY.hy, base = BODY.hipY + BODY.headY;
  const g = new THREE.Group();
  head.add(g);
  const drum = (r0, r1, h, c, y) => put(new THREE.CylinderGeometry(r0, r1, h, 18), c, g, 0, y, 0);
  if (kind === 'chef') {
    g.position.set(0, hy * 0.62, -R * 0.12); g.rotation.x = -0.16;
    drum(hx * 0.88, hx * 0.86, R * 0.42, col, R * 0.12);
    ball(R * 1.02, 0xfffaf0, g, 0, R * 0.62, 0, 1.11, 0.52, 1.05);
    for (let i = 0; i < 5; i++) ball(R * 0.5, 0xfffaf0, g, Math.sin(i * 1.257) * hx * 0.55, R * 0.72, Math.cos(i * 1.257) * R * 0.55, 1, 0.75, 1);
    return base + hy * 0.62 + R * 1.15;
  }
  if (kind === 'straw') {
    g.position.set(0, hy * 0.55, -R * 0.08); g.rotation.x = -0.12;
    drum(R * 1.72, R * 1.85, R * 0.07, col, 0);
    drum(hx * 0.8, hx * 1.02, R * 0.62, col, R * 0.32);
    ball(hx * 0.8, col, g, 0, R * 0.62, 0, 1, 0.25, 1);
    drum(hx, hx * 1.045, R * 0.17, 0xa8442e, R * 0.12);
    return base + hy * 0.55 + R * 0.85;
  }
  g.position.set(0, hy * 0.5, -R * 0.06); g.rotation.x = -0.12;             // 'cap'
  drum(hx * 1.0, hx * 1.02, R * 0.26, col, R * 0.08);
  ball(hx, col, g, 0, R * 0.2, 0, 1, 0.55, 1);
  ball(R * 0.62, col, g, 0, 0, R * 0.98, 1.15, 0.1, 0.75);
  return base + hy * 0.5 + R * 0.8;
}

// Things villagers carry about, hung from the right fist (y up, wherever it is)
function bodyProp(kind, g, put, ball, fistY) {
  if (kind === 'loaf') {
    put(new THREE.CapsuleGeometry(0.065, 0.24, 3, 10), 0xc07a34, g, 0, 0.05, 0.05).rotation.z = Math.PI / 2;
    for (const x of [-0.09, 0, 0.09]) put(new THREE.CapsuleGeometry(0.012, 0.06, 1, 5), 0xf0cf90, g, x, 0.112, 0.05).rotation.set(Math.PI / 2, 0, 0.5);
  } else if (kind === 'basket') {
    put(new THREE.CylinderGeometry(0.15, 0.11, 0.14, 12), 0x9a6a38, g, 0, -0.24, 0.02);
    put(new THREE.TorusGeometry(0.135, 0.014, 5, 12, Math.PI), 0x7a4f28, g, 0, -0.17, 0.02);
    for (const [x, z, c] of [[-0.06, 0.03, 0xc8382c], [0.06, 0.04, 0xd9552c], [0, -0.05, 0xb82f2f], [0.01, 0.08, 0x8fae3a]]) ball(0.052, c, g, x, -0.15, z);
  } else {                                 // 'rake', teeth on the ground: held the other way up they hide the face
    put(new THREE.CylinderGeometry(0.018, 0.02, fistY + 0.12, 6), 0x8a5f36, g, 0, (0.32 - fistY) / 2, 0.03);
    put(new THREE.BoxGeometry(0.34, 0.035, 0.035), 0x6e4a2e, g, 0, 0.1 - fistY, 0.03);
    for (let i = 0; i < 6; i++) put(new THREE.CylinderGeometry(0.01, 0.007, 0.1, 5), 0x6e4a2e, g, -0.14 + i * 0.056, 0.05 - fistY, 0.03);
  }
}

// A raised arm leans outwards, or it would go up through the big round head.
// Call it after turning the arms: hanging or level arms are left straight.
function clearHead(av) {
  av.arms.forEach((arm, i) => { arm.rotation.z = (i ? 1 : -1) * Math.max(0, -Math.cos(arm.rotation.x)); });
}

// Sitting, riding and jumping lift the knees, which a skirt or coat tails would not follow
function fitSkirt(av) {
  if (av.skirt) av.skirt.visible = av.legs.every(l => Math.abs(l.rotation.x) < 0.7 && !l.rotation.z);
}

// Every body has shapes of its own, so throw them away with it. What it was
// holding is shared with the rest of the game and is left alone.
function dropPerson(p) {
  p.group.traverse(o => { if (o.isMesh && o.material === bodyMat) o.geometry.dispose(); });
}

// ---- how a villager looks when nobody has said ----
// Taken in turn, so neighbours differ and everyone looks the same on every visit.
const VILLAGERS = [
  { wear: 'dress', style: 'braid', skin: 0xb87a50, hair: 0x2a1a12 },
  { wear: 'shirt', style: 'short', skin: 0xe8b890, hair: 0x6a4a2a },
  { wear: 'dungarees', hat: 'straw', beard: true, skin: 0xeec3a0, hair: 0xd8d4cc, pants: 0x5b5140 },
  { wear: 'dress', style: 'bun', skin: 0xf0c8a4, hair: 0xa8522a },
  { wear: 'shirt', style: 'short', tache: true, skin: 0xa86c44, hair: 0x1e1612, pants: 0x4e4436 },
  { wear: 'dress', style: 'long', skin: 0xe8b890, hair: 0xc89a50 },
  { wear: 'dungarees', style: 'short', skin: 0x8a5a38, hair: 0x1a1210, pants: 0x3e4a62 },
  { wear: 'shirt', style: 'ponytail', lashes: true, skin: 0xc68a5c, hair: 0x3a2418, pants: 0x4e4436 },
  { wear: 'shirt', style: 'short', beard: true, skin: 0xe0ac7e, hair: 0x8a4a22 },
  { wear: 'dress', style: 'bob', skin: 0x744628, hair: 0x1a1210 },
];
let villagersMade = 0;
function makeVillager(shirt, hair, look) {
  const given = { shirt };
  if (hair !== undefined) given.hair = hair;
  const usual = look ? { skin: 0xe8b890, hair: 0x3a2a18 } : VILLAGERS[villagersMade++ % VILLAGERS.length];
  return makePerson({ pants: 0x4a4a5c, ...usual, ...given, ...look });
}
