// daynight.js — The clock, the sky, and what the light does through a day
// Part of Na Selo. Files share one global scope and load in order (see index.html).
//
// A whole day takes about fifteen minutes: ten of daylight and five of dark.
//   DAY.h        the hour, 0 to 24
//   DAY.night    0 in daylight, 1 once it is properly dark
//   DAY.rest()   run the clock on to the next evening or morning (benches)
//   updateDay(dt), aimSun(), daySync(h)   called from main.js and multiplayer.js
'use strict';

const DAY = (() => {
  const START = 9;                               // a new game begins on a bright morning
  const hoursPerSecond = h => (h >= 6 && h < 20 ? 14 / 600 : 10 / 300);
  const C = c => new THREE.Color(c);
  // hour, sky, light from above, light off the ground, how much, sun or moon, how much, night
  const KEYS = [
    [0,    0x1d2850, 0x8797d8, 0x3d3c55, 0.72, 0xa8bcff, 0.60, 1],
    [4.8,  0x232e58, 0x8797d8, 0x3d3c55, 0.72, 0xa8bcff, 0.50, 1],
    [5.4,  0x5a5d92, 0xa3a6d8, 0x4a4454, 0.74, 0xffb080, 0.05, 0.9],
    [6.3,  0xb9a4bc, 0xc8bcd4, 0x5c5248, 0.80, 0xffa868, 0.85, 0.45],
    [7.6,  0xa9cbe4, 0xd2e2fa, 0x66644a, 0.88, 0xffdca8, 1.50, 0],
    [10,   0x9ec8e8, 0xd6e8ff, 0x6d6a48, 0.95, 0xffe9bd, 1.80, 0],
    [16,   0x9ec8e8, 0xd6e8ff, 0x6d6a48, 0.95, 0xffe9bd, 1.80, 0],
    [18.2, 0xb4c2da, 0xd8dcf0, 0x6a6048, 0.88, 0xffcf90, 1.55, 0.05],
    [19.5, 0x9d8ab4, 0xc4b4d0, 0x5c4c48, 0.80, 0xff9a58, 1.00, 0.55],
    [20.5, 0x666a9e, 0x9a9cd4, 0x4a4252, 0.76, 0xffa080, 0.05, 0.95],
    [21.6, 0x27325e, 0x8797d8, 0x3d3c55, 0.72, 0xa8bcff, 0.55, 1],
    [24,   0x1d2850, 0x8797d8, 0x3d3c55, 0.72, 0xa8bcff, 0.60, 1],
  ].map(([h, sky, up, down, amb, sunC, sunI, night]) => ({ h, sky: C(sky), up: C(up), down: C(down), amb, sunC: C(sunC), sunI, night }));
  const DAY_LIGHT = KEYS[6];

  const hemi = scene.children.find(o => o.isHemisphereLight);
  const sky = scene.background, fog = scene.fog.color;
  const plazaLamps = [], clouds = [];
  scene.traverse(o => {
    if (o.isPointLight && o.color.getHex() === 0xffdf90 && o.intensity === 6) plazaLamps.push(o);
    if (o.isMesh && o.material.vertexColors && o.material.fog === false) clouds.push(o.material);
  });
  const cloudDay = C(0xffffff), cloudNight = C(0x59628e), cloudDusk = C(0xf0b8a4);

  // ---------- sun, moon and stars: they go round with you, behind everything ----------
  const heavens = new THREE.Group();
  scene.add(heavens);
  const sprite = (draw, size) => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    draw(cv.getContext('2d'));
    const map = new THREE.CanvasTexture(cv);
    map.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, fog: false }));
    s.scale.setScalar(size);
    s.renderOrder = -2;
    heavens.add(s);
    return s;
  };
  const sunDisc = sprite(c => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,250,225,1)'); g.addColorStop(0.2, 'rgba(255,244,200,1)');
    g.addColorStop(0.26, 'rgba(255,232,170,.4)'); g.addColorStop(1, 'rgba(255,220,150,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  }, 46);
  const moonDisc = sprite(c => {
    const g = c.createRadialGradient(64, 64, 24, 64, 64, 64);
    g.addColorStop(0, 'rgba(200,215,255,.4)'); g.addColorStop(1, 'rgba(200,215,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    c.fillStyle = '#eef2ff'; c.beginPath(); c.arc(64, 64, 24, 0, 7); c.fill();
    c.fillStyle = 'rgba(150,165,205,.5)';
    for (const [x, y, r] of [[56, 57, 6], [72, 68, 8], [60, 76, 4], [74, 52, 3]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  }, 26);
  const starM = new THREE.PointsMaterial({ color: 0xffffff, size: 1.8, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false });
  {
    let s = 77;
    const r = () => (s = s * 16807 % 2147483647) / 2147483647, P = [];
    for (let i = 0; i < 420; i++) {
      const a = r() * Math.PI * 2, y = 0.08 + r() * 0.92, k = Math.sqrt(1 - y * y) * 205;
      P.push(Math.cos(a) * k, y * 205, Math.sin(a) * k);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    const stars = new THREE.Points(g, starM);
    stars.renderOrder = -3;
    stars.frustumCulled = false;
    heavens.add(stars);
  }

  // ---------- lit windows: a warm pane just outside the glass of the houses ----------
  const paneM = new THREE.MeshBasicMaterial({ color: 0xffc873, transparent: true, opacity: 0, depthWrite: false });
  const panes = (() => {
    const P = [], I = [], v = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
    let count = 0;
    scene.updateMatrixWorld(true);
    scene.traverse(o => {
      if (!o.isMesh || o.material !== mat.glass || o.geometry.type !== 'BoxGeometry') return;
      const { width: w, height: h, depth: d } = o.geometry.parameters, thin = Math.min(w, d), broad = Math.max(w, d);
      if (thin > 0.3 || broad < 0.75 || broad > 2 || h < 0.55 || h > 1.6) return;
      for (const s of [-1, 1]) {
        const alongX = w > d;
        n.set(alongX ? 0 : s, 0, alongX ? s : 0).transformDirection(o.matrixWorld);
        o.getWorldPosition(c);
        if (roomAt(c.x + n.x * 0.35, c.z + n.z * 0.35)) continue;       // the inside of the pane
        if (++count % 4 === 0) continue;                                 // somebody is always out
        const at = P.length / 3, t = thin / 2 + 0.012, b = broad / 2, y = h / 2;
        for (const [a, e] of [[-b, -y], [b, -y], [b, y], [-b, y]]) P.push(...v.set(alongX ? a : s * t, e, alongX ? s * t : a).applyMatrix4(o.matrixWorld).toArray());
        I.push(at, at + 1, at + 2, at, at + 2, at + 3);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    paneM.side = THREE.DoubleSide;
    const m = new THREE.Mesh(g, paneM);
    m.visible = false;
    m.renderOrder = 2;
    scene.add(m);
    return m;
  })();

  // ---------- headlights: a pool of light on the road ahead of everything moving ----------
  const BEAMS = 64;
  const beamM = new THREE.MeshBasicMaterial({ map: STREET.glow, transparent: true, depthWrite: false, fog: false, opacity: 0,
    blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 });
  const beams = new THREE.InstancedMesh(new THREE.PlaneGeometry(9, 4.6).rotateX(-Math.PI / 2), beamM, BEAMS);
  beams.count = 0;
  beams.frustumCulled = false;
  beams.renderOrder = 3;
  scene.add(beams);
  const spot = new THREE.Object3D();
  function aimBeams() {
    beams.visible = day.night > 0.05;
    if (!beams.visible) return;
    let n = 0;
    const put = (x, z, fx, fz, yaw, size) => {
      if (n >= BEAMS || Math.hypot(x - pos.x, z - pos.z) > 130) return;
      const on = size.front + 4.1;                       // from the lamps at its nose
      spot.position.set(x + fx * on, 0.16, z + fz * on);
      spot.rotation.y = yaw;
      spot.updateMatrix();
      beams.setMatrixAt(n++, spot.matrix);
    };
    for (const v of vehicles) if (!v.hidden) put(v.mesh.position.x, v.mesh.position.z, Math.cos(v.yaw), -Math.sin(v.yaw), v.yaw, v.size);
    for (const c of worldCars) if (c.driver && !c.away) put(c.x, c.z, Math.sin(c.yaw), Math.cos(c.yaw), c.yaw - Math.PI / 2, carSize(c.type));
    beams.count = n;
    beams.instanceMatrix.needsUpdate = true;
    beamM.opacity = day.night * 0.42;
  }

  // ==================== the clock ====================
  const now = { sky: C(0), up: C(0), down: C(0), sunC: C(0), amb: 1, sunI: 1, night: 0 };
  const dir = new THREE.Vector3(), low = new THREE.Vector3();
  let indoors = 0, floodlit = 0, skipTo = null, onArrive = null, behind = 0;
  const day = {
    h: START, night: 0,
    get resting() { return skipTo !== null; },
    // Benches: evening if it is light, morning if it is dark
    rest(done) {
      if (skipTo !== null) return;
      skipTo = day.h >= 5.5 && day.h < 20.5 ? 20.8 : 7.5;
      onArrive = done;
    },
    // Joined to a game whose clock is `hours` ahead, because the host is resting: run after it
    follow(hours) { behind = hours; },
    label() {
      const m = Math.floor(day.h * 6) * 10;      // in tens of minutes, so it does not flicker by
      return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    },
    dir, update,
  };
  const mix = (a, b, t) => a + (b - a) * t;
  function update(dt) {
    if (skipTo !== null) {
      const left = ((skipTo - day.h) % 24 + 24) % 24, step = dt * 4.5;
      if (left <= step || left > 23.5) {
        day.h = skipTo;
        skipTo = null;
        const done = onArrive;
        onArrive = null;
        if (done) done();
      } else day.h = (day.h + step) % 24;
    } else if (behind > 0) {
      const step = Math.min(behind, dt * Math.max(4.5, behind * 4));
      behind -= step;
      day.h = (day.h + step) % 24;
    } else day.h = (day.h + dt * hoursPerSecond(day.h)) % 24;

    let i = 1;
    while (i < KEYS.length - 1 && KEYS[i].h < day.h) i++;
    const a = KEYS[i - 1], b = KEYS[i], t = Math.min(1, Math.max(0, (day.h - a.h) / (b.h - a.h)));
    for (const k of ['sky', 'up', 'down', 'sunC']) now[k].copy(a[k]).lerp(b[k], t);
    for (const k of ['amb', 'sunI', 'night']) now[k] = mix(a[k], b[k], t);

    // Matches and minigames are played under floodlights, so nobody loses a ball
    // in the dark; and a room has its lamps on
    const ease = Math.min(1, dt * 1.5);
    floodlit = mix(floodlit, (typeof COMP !== 'undefined' && COMP.on) || (typeof mg !== 'undefined' && mg) ? 1 : 0, ease);
    indoors = mix(indoors, roomAt(pos.x, pos.z) || inPoolHall(pos.x, pos.z) ? 1 : 0, Math.min(1, dt * 4));
    const f = floodlit * now.night * 0.6;
    for (const k of ['up', 'down', 'sunC']) now[k].lerp(DAY_LIGHT[k], f);
    now.amb = mix(now.amb, DAY_LIGHT.amb, f);
    now.sunI = mix(now.sunI, 1.3, f);
    day.night = now.night;

    sky.copy(now.sky);
    fog.copy(now.sky);
    hemi.color.copy(now.up).lerp(DAY_LIGHT.up, indoors * now.night * 0.7);
    hemi.groundColor.copy(now.down).lerp(DAY_LIGHT.down, indoors * now.night * 0.7);
    hemi.intensity = mix(now.amb, 0.95, indoors * now.night);
    sun.color.copy(now.sunC);
    sun.intensity = now.sunI;

    // the sun from east to west; the moon stands high in the south all night
    const daytime = day.h > 5.4 && day.h < 20.5, w = (day.h - 5.4) / 15.1 * Math.PI;
    if (daytime) dir.set(Math.cos(w) * 0.85, 0.42 + 0.72 * Math.sin(w), 0.36).normalize();
    else dir.set(-0.42, 0.8, 0.36).normalize();

    // ---- what is up there ----
    heavens.position.set(camera.position.x, 0, camera.position.z);
    low.set(Math.cos(w), Math.sin(w) * 0.95 - 0.03, 0.36).normalize().multiplyScalar(200);
    sunDisc.position.copy(low);
    sunDisc.visible = day.h > 5.2 && day.h < 20.7;
    sunDisc.material.color.copy(now.sunC);
    const m = ((day.h - 19.5 + 24) % 24) / 11 * Math.PI;
    moonDisc.position.set(Math.cos(m) * 170, Math.sin(m) * 120, 100);
    moonDisc.visible = m < Math.PI && now.night > 0.3;
    moonDisc.material.opacity = Math.min(1, now.night * 1.2);
    starM.opacity = Math.max(0, now.night - 0.6) * 2.2;
    for (const c of clouds) {
      const dusk = 1 - Math.abs(now.night - 0.5) * 2;
      c.color.copy(cloudDay).lerp(cloudNight, now.night).lerp(cloudDusk, Math.max(0, dusk) * 0.7);
    }

    // ---- what lights up down here ----
    STREET.night(now.night);
    STREET.carryLight(dt);
    for (const l of plazaLamps) l.intensity = 3 + 13 * now.night;
    panes.visible = now.night > 0.02;
    paneM.opacity = now.night * 0.92;
    aimBeams();
  }
  return day;
})();

function updateDay(dt) { DAY.update(dt); }
// The sun's shadow box follows the player: one map can't cover a world this wide
// at any useful resolution, so it covers wherever you actually are
function aimSun() {
  sun.position.set(pos.x + DAY.dir.x * 76, DAY.dir.y * 76, pos.z + DAY.dir.z * 76);
  sun.target.position.set(pos.x, 0, pos.z);
  sun.target.updateMatrixWorld();
}
// While joined to somebody's game the host keeps the time
function daySync(h) {
  if (typeof h !== 'number' || !isFinite(h)) return;
  const d = ((h - DAY.h + 36) % 24) - 12;        // the short way round the clock
  DAY.follow(d > 0.3 && d < 3 ? d : 0);
  if (d <= 0.3 || d >= 3) DAY.h = (DAY.h + (Math.abs(d) > 0.5 ? d : d * 0.1) + 24) % 24;
}
