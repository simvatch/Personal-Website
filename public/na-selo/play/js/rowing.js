// rowing.js — The racing shells: their sculls, the stroke, the rowers and the mirror
// Part of Na Selo. Files share one global scope and load in order (see index.html).
//
// Rowers sit with their backs to where they are going, facing the stern (-z), and
// the shell runs bow first (+z). The one on the lake has room for four; everybody
// in a regatta has a single scull. sports.js moves the boats and says who is aboard.
'use strict';

const BOAT_Y = -0.4;                // the shell rides with its keel just under the water
const BOAT_EYE = BOAT_Y + 1.38;     // sat on the sliding seat
const SHELLS = {
  four: { seats: [1.95, 0.65, -0.65, -1.95], z: [-4.7, 4.7], scull: 0.9, clear: [4.7, 2.4, 0, -2.4, -4.7], turn: 1 },
  one:  { seats: [0], z: [-2, 3.9], scull: 0.72, clear: [3.9, 0, -2], turn: 1.5 },
};
const OARLOCK = { x: 0.8, y: 0.5, back: 0.42 };       // where a scull turns, from the seat
// ---------- the stroke ----------
// It is timed from the catch (0) round to the next. In the drive the blade stands
// upright in the water and goes from the bow end to the stern end, which sends the
// boat the other way. It comes out, is turned flat, and is carried back over the water.
const STROKE = { drive: 0.42, reach: 0.92, finish: -0.6 };    // the last two: how far round the blade is, towards the bow
const rowEase = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
function strokeAt(p, out = {}) {
  const S = STROKE, drive = p < S.drive, t = drive ? p / S.drive : (p - S.drive) / (1 - S.drive);
  const go = (1 - Math.cos(t * Math.PI)) / 2;
  out.sweep = drive ? S.reach + (S.finish - S.reach) * go : S.finish + (S.reach - S.finish) * go;
  out.wet = p > 0.6 ? rowEase(0.965, 1, p) : 1 - rowEase(S.drive - 0.05, S.drive + 0.02, p);
  out.flat = rowEase(S.drive, S.drive + 0.09, p) - rowEase(0.84, 0.95, p);
  return out;
}
const HANGING = new THREE.Vector3(0, -1, 0);

// Built plain, as the lower graphics levels draw it: models.js has the real one
const shellMat = { hull: new THREE.MeshLambertMaterial({ color: 0xf4f4f0 }), dark: new THREE.MeshLambertMaterial({ color: 0x24262b, side: THREE.DoubleSide }),
                   blade: new THREE.MeshLambertMaterial({ color: 0x1f5fae }) };
function makeShell(kind) {
  const K = SHELLS[kind], [z0, z1] = K.z, mesh = new THREE.Group(), hull = new THREE.Group();
  const put = (g, geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z); o.rotation.set(rx, ry, rz);
    o.castShadow = true;
    g.add(o);
    return o;
  };
  put(hull, new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), shellMat.hull, 0, 0.4, (z0 + z1) / 2).scale.set(0.3, 0.36, (z1 - z0) / 2);
  put(hull, new THREE.CircleGeometry(1, 20), shellMat.hull, 0, 0.4, (z0 + z1) / 2, -Math.PI / 2).scale.set(0.3, (z1 - z0) / 2, 1);
  const a = Math.min(...K.seats) - 0.98, b = Math.max(...K.seats) + 0.62;
  put(hull, new THREE.BoxGeometry(0.44, 0.01, b - a), shellMat.dark, 0, 0.408, (a + b) / 2);
  for (const z of K.seats) for (const s of [-1, 1]) put(hull, new THREE.CylinderGeometry(0.02, 0.02, 0.62, 5), shellMat.dark, s * 0.53, 0.44, z - OARLOCK.back - 0.1, 0, s * -0.35, Math.PI / 2);
  mesh.add(newLook(hull, 'shell', [K.seats, z0, z1], { far: 45 }));
  const k = K.scull, places = K.seats.map(z => {
    const seat = new THREE.Group();
    put(seat, new THREE.BoxGeometry(0.28, 0.05, 0.18), shellMat.dark, 0, 0.465, 0);
    seat.position.z = z;
    mesh.add(newLook(seat, 'seat', [], { far: 14 }));
    const sculls = [-1, 1].map(side => {
      const gate = new THREE.Group(), scull = new THREE.Group();
      put(scull, new THREE.CylinderGeometry(0.02, 0.02, 2.35 * k, 5), shellMat.dark, 0.455 * k, 0, 0, 0, 0, Math.PI / 2);
      put(scull, new THREE.BoxGeometry(0.46, 0.21, 0.012), shellMat.blade, 1.6 * k + 0.23, -0.025, 0);
      gate.position.set(side * OARLOCK.x, OARLOCK.y, z - OARLOCK.back);
      scull.scale.x = side;                       // the pair are mirror images
      gate.add(newLook(scull, 'scull', [k], { far: 32 }));
      mesh.add(gate);
      return { gate, scull, side, tuck: 0 };
    });
    return { z, seat, sculls };
  });
  // the middle of the blade is this far out from the gate, and drops this far to the water
  const out = 1.6 * k + 0.23, drop = d => -Math.asin((OARLOCK.y - (BOAT_Y * -1 - 0.24) - d) / out);
  mesh.shell = { kind, places, hand: 0.74 * k, out, wet: drop(-0.05), dry: drop(0.16), afloat: drop(0), phase: 0, rest: 1, pose: strokeAt(0),
                 used: 1, riders: [], at: null, speed: 0,
                 pull: 0, heard: null };            // heard: [phase, pull] from whoever is rowing it elsewhere
  return mesh;
}
// Move the sculls and the seats to where the stroke has got to
function poseShell(mesh, tucked) {
  const S = mesh.shell, p = strokeAt(S.phase, S.pose), r = S.rest;
  // at rest the blades lie flat on the water, out to the sides
  p.sweep *= 1 - r;
  p.flat += (1 - p.flat) * r;
  p.lift = (S.dry + (S.wet - S.dry) * p.wet) * (1 - r) + S.afloat * r;
  p.lean = 0.02 + p.sweep * 0.36;
  p.slide = 0.02 - p.sweep * 0.15;
  S.places.forEach((at, i) => {
    const used = i < S.used;
    at.seat.position.z = at.z + (used ? p.slide : 0);
    for (const o of at.sculls) {
      o.gate.visible = used;
      if (!used) continue;
      // beside the quay or the bank a blade is drawn in along the hull
      o.tuck += ((tucked && tucked(at, o) ? 1 : 0) - o.tuck) * 0.12;
      const sweep = p.sweep + (-1.4 - p.sweep) * o.tuck;
      o.sweep = sweep;
      o.gate.rotation.set(0, -o.side * sweep, o.side * p.lift);
      o.scull.rotation.x = Math.max(p.flat, o.tuck) * Math.PI / 2;
    }
  });
}
// Sit somebody on seat i, back to the bow, hands on the sculls. `rider` hangs in the
// boat itself, or stands in the world if `world` is set.
const rowArm = new THREE.Vector3(), rowTurn = new THREE.Quaternion();
function seatRower(av, mesh, i, world) {
  const S = mesh.shell, at = S.places[i] || S.places[0], p = S.pose, l = p.lean, hipY = 0.5, g = av.group;
  const x = 0, y = hipY - 0.72 * Math.cos(l), z = at.z + p.slide + 0.72 * Math.sin(l);
  g.rotation.order = 'YXZ';
  if (world) {
    const a = mesh.rotation.y;
    g.position.set(mesh.position.x + Math.sin(a) * z + Math.cos(a) * x, mesh.position.y + y, mesh.position.z + Math.cos(a) * z - Math.sin(a) * x);
    g.rotation.set(l, a + Math.PI, 0);
  } else {
    g.position.set(x, y, z);
    g.rotation.set(l, Math.PI, 0);
  }
  for (const leg of av.legs) leg.rotation.x = -1.45 - l;      // feet stay in the shoes
  av.arms.forEach((arm, j) => {
    const o = at.sculls[j ? 0 : 1], s = o.side, c = Math.cos(p.lift);   // their left hand is on the +x side
    // from the shoulder to the handle, turned round into the rower's own frame
    const hx = s * OARLOCK.x - S.hand * s * Math.cos(o.sweep) * c, hy = OARLOCK.y - S.hand * Math.sin(p.lift), hz = at.z - OARLOCK.back - S.hand * Math.sin(o.sweep) * c;
    const dx = hx - s * 0.215, dy = hy - hipY - 0.53 * Math.cos(l), dz = hz - (at.z + p.slide - 0.53 * Math.sin(l));
    rowArm.set(-dx, dy * Math.cos(l) - dz * Math.sin(l), -dy * Math.sin(l) - dz * Math.cos(l));
    const far = rowArm.length();
    rowArm.applyAxisAngle(ROW_Z, -arm.parent.rotation.z).normalize();
    arm.quaternion.setFromUnitVectors(HANGING, rowArm);
    arm.scale.y = Math.max(0.6, Math.min(1.15, far / 0.57));  // a bent elbow is a shorter reach
  });
  av.rowed = true;
}
const ROW_Z = new THREE.Vector3(0, 0, 1);
// Out of the boat: everything back as it was
function unseatRower(av) {
  if (!av.rowed) return;
  av.rowed = false;
  av.group.rotation.set(0, av.group.rotation.y, 0, 'XYZ');
  for (const arm of av.arms) { arm.rotation.set(0, 0, 0); arm.scale.y = 1; }
}

// ---------- every frame, for every shell there is ----------
const shells = [];
function launchShell(mesh) { shells.push(mesh); scene.add(mesh); return mesh; }
function rowingTick(dt) {
  if (!(dt > 0)) return;
  const mine = rowing && haveOars() ? (boatRacing() ? boat.one : boat.four) : null;
  for (let i = shells.length - 1; i >= 0; i--) {
    const m = shells[i], S = m.shell, own = m === boat.one || m === boat.four, at = own ? boat : m.position;
    if (!own && !m.parent) { shells.splice(i, 1); continue; }
    // how fast it is going, bow first
    const a = own ? boat.yaw : m.rotation.y, v = S.at ? ((at.x - S.at[0]) * Math.sin(a) + (at.z - S.at[1]) * Math.cos(a)) / dt : 0;
    S.at = [at.x, at.z];
    S.speed += ((Math.abs(v) < 9 ? v : 0) - S.speed) * Math.min(1, dt * 6);
    if (own && !m.visible) continue;
    const heard = m === mine ? null : S.heard;
    S.heard = null;                    // said afresh every frame (see mpUpdate)
    const pull = heard ? heard[1] : m === mine ? (inPlay() && !competitionCountdown() ? moveForward() : 0) : Math.abs(S.speed) > 0.5 ? Math.sign(S.speed) : 0;
    if (own) S.used = m === boat.one ? 1 : Math.max(rowing || boat.crew.length ? 1 : 0, boat.crew.length);
    if (pull) S.phase = (S.phase + dt * Math.sign(pull) * (0.36 + Math.abs(S.speed) * 0.06) + 1) % 1;   // backing down is the stroke in reverse
    if (heard) { const off = heard[0] - S.phase; S.phase = (S.phase + (off - Math.round(off)) * Math.min(1, dt * 8) + 1) % 1; }   // in time with them
    S.pull = pull;
    S.rest = Math.max(0, Math.min(1, S.rest + dt * (pull ? -3 : 1.6)));
    poseShell(m, own && rowing && !boatRacing() ? (at2, o) => {
      const d = at2.z - OARLOCK.back, x = o.side * (OARLOCK.x + S.out + 0.2), c = Math.cos(a), s = Math.sin(a);
      return !boatCanGo(boat.x + s * d + c * x, boat.z + c * d - s * x);
    } : null);
    for (const r of S.riders) seatRower(r, m, 0);
  }
  mirrorAhead();
}

// How far a hull has pushed the buoy at x, z under the water
function underShell(x, z) {
  for (const m of shells) {
    if (!m.visible) continue;
    const dx = x - m.position.x, dz = z - m.position.z, c = Math.cos(m.rotation.y), s = Math.sin(m.rotation.y), K = SHELLS[m.shell.kind].z;
    const along = dx * s + dz * c, over = Math.max(K[0] - along, along - K[1], 0);
    if (over < 0.5 && Math.abs(dx * c - dz * s) < 0.55) return 0.6 * (1 - over * 2);
  }
  return 0;
}

// Sat back a little from the seat, so that your own hands and sculls are in view
function rowerEye() {
  camera.position.x += Math.sin(boat.yaw) * 0.36;
  camera.position.z += Math.cos(boat.yaw) * 0.36;
  camera.position.y += 0.06;
}

// ---------- the mirror ----------
// A rower cannot see ahead, so a small mirror at the top of the screen shows it.
// The picture is not turned left for right: steer left and the bow goes left in it.
const rowMirror = {
  rt: new THREE.WebGLRenderTarget(16, 16), cam: new THREE.PerspectiveCamera(30, 3.4, 0.2, 260), wide: 0, turn: 0, glass: null,
};
{
  const R = rowMirror;
  // stored just as the screen is, so that no shader has to be built twice (see mirrorRT in multiplayer.js)
  R.rt.isXRRenderTarget = true;
  R.rt.texture.colorSpace = THREE.SRGBColorSpace;
  R.rt.texture.internalFormat = 'RGBA8';
  R.glass = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    uniforms: { tex: { value: R.rt.texture }, shape: { value: 3.4 } }, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tex; uniform float shape; varying vec2 at;
      void main() {
        vec2 p = (at - 0.5) * vec2(shape, 1.0), box = vec2(shape, 1.0) * 0.5 - 0.17;
        float d = length(max(abs(p) - box, 0.0)) - 0.17, w = fwidth(d);
        vec3 rim = mix(vec3(0.09, 0.1, 0.12), vec3(0.5, 0.53, 0.57), smoothstep(-0.055, -0.03, d) * smoothstep(0.0, -0.02, d) * (0.45 + 0.55 * at.y));
        vec3 seen = texture2D(tex, (at - 0.5) * 1.1 + 0.5).rgb;
        seen = mix(seen, vec3(1.0), 0.05 * smoothstep(0.35, 0.0, abs(p.x * 0.5 + p.y - 0.6)));
        gl_FragColor = vec4(mix(seen, rim, smoothstep(-0.055 - w, -0.055 + w, d)), 1.0 - smoothstep(-w, w, d));
      }`,
  }));
  R.glass.renderOrder = 1000;
  R.glass.frustumCulled = false;
  R.glass.visible = false;
  camera.add(R.glass);
}
// How far down the screen the mirror hangs and how wide it may be, in pixels: clear of
// the map and of the lobby code, wherever this screen has them
function mirrorPlace(R) {
  const W = innerWidth, H = innerHeight, box = id => document.getElementById(id).getBoundingClientRect();
  const upright = W < H, w = Math.min(W * (upright ? 0.9 : 0.42), H * 0.26 * 3.4), l = (W - w) / 2, r = l + w;
  let top = H * 0.02;
  for (const b of [box('mpHud'), box('mapWrap')])
    if (b.width && b.left < r + 6 && b.right > l - 6 && b.top < top + w / 3.4 + 6 && b.top < H * 0.3) top = Math.max(top, b.bottom + 6);
  R.w = w / H; R.top = top / H;
}
function mirrorAhead() {
  const R = rowMirror, on = rowing && !(COMP.on && COMP.on.phase === 'intro');
  R.glass.visible = on;
  if (!on) { R.turn = R.placed = 0; return; }
  if (R.placed++ % 20 === 0) mirrorPlace(R);
  // across the top of the view, whatever shape the screen is
  const z = 0.5, tall = Math.tan(camera.fov * Math.PI / 360) * z * 2, wide = tall * camera.aspect, w = R.w * tall, h = w / 3.4;
  R.glass.scale.set(w, h, 1);
  R.glass.position.set(0, tall / 2 - h / 2 - tall * R.top, -z);
  const px = Math.round(window.innerWidth * w / wide * Math.min(1.5, renderer.getPixelRatio()));
  if (Math.abs(px - R.wide) > 8) { R.wide = px; R.rt.setSize(px, Math.round(px / 3.4)); R.turn = 0; }
  if (R.turn++ % (GFX.level > 1 ? 4 : 2)) return;
  const race = boatRacing(), ahead = race ? 1.2 : 2.5, a = boat.yaw;
  R.cam.position.set(boat.x + Math.sin(a) * ahead, BOAT_Y + 1.75, boat.z + Math.cos(a) * ahead);
  R.cam.rotation.set(-0.07, a + Math.PI, 0, 'YXZ');
  R.cam.far = Math.min(260, camera.far);
  R.cam.updateProjectionMatrix();
  R.cam.updateMatrixWorld();
  const sh = renderer.shadowMap, was = [sh.autoUpdate, sh.needsUpdate];
  sh.autoUpdate = sh.needsUpdate = false;                  // the shadows of the last picture will do
  R.glass.visible = false;
  renderer.setRenderTarget(R.rt);
  renderer.render(scene, R.cam);
  renderer.setRenderTarget(null);
  R.glass.visible = true;
  [sh.autoUpdate, sh.needsUpdate] = was;
}
