// spectate.js — Watching other people's matches from behind the rope
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

// Whoever referees a fixture sends out a small live picture of it: the AI
// players, the ball and the score. Anyone in the lobby who is not playing sees
// that, with a rope round the venue that they cannot cross.
const shows = new Map();        // sender's id → the match they are showing
const ropes = new Map();        // venue → the rope round it
const SPEC = { t: 0, n: 0, fx: [], warned: -1e9, over: null, overT: 0 };
const SHOW_REACH = 130;         // metres from a venue that the detail is worth sending

// ==================== where the ropes go ====================
const box = (x0, x1, z0, z1) => ({ cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, rx: (x1 - x0) / 2, rz: (z1 - z0) / 2 });
const oval = (o, w) => ({ cx: o.x, cz: o.z, rx: o.rx + w / 2 + 1.2, rz: o.rz + w / 2 + 1.2, round: true });
const court = i => box(TENNIS[i][0] - 7.5, TENNIS[i][0] + 7.5, TENNIS[i][1] - 14, TENNIS[i][1] + 14);
const JAV_LINE = eventById('javelin').spot;
const ROPED = {
  track:      oval(ATH, ATH.w),
  longjump:   box(ATH.x - 15, ATH.x + 7, ATH.z - 8, ATH.z + 9),
  javelin:    box(JAV_LINE[0] - 3, 144.5, JAV_LINE[1] - 10.5, JAV_LINE[1] + 10.5),   // up to the road
  pool:       box(POOL_WATER.x0 - 0.3, POOL_WATER.x1 + 0.3, POOL_WATER.z0 - 0.3, POOL_WATER.z1 + 0.3),
  lake:       box(LAKE.x - LAKE.hw - 0.5, LAKE.x + LAKE.hw + 0.5, LAKE.z - LAKE.hd - 0.5, LAKE.z + LAKE.hd + 0.5),
  racecourse: oval(HTRACK, HTRACK.w),
  archery:    box(ARCHERY.x - 3, ARCHERY.x + ARCHERY.len + 3, ARCHERY.z - 8, ARCHERY.z + 8),
  pitch:      box(PITCH.x - PITCH.hw - 3, PITCH.x + PITCH.hw + 3, PITCH.z - PITCH.hd - 1.5, PITCH.z + PITCH.hd + 1.5),
  court:      court(0),
  court1:     court(1),
};
const GOLF_ROOM = 4;            // the links are too big to rope off: golfers get elbow room instead

// venues with somebody else's match on them, for a player with nothing on
function liveVenues() {
  const out = new Set();
  if (net.mode && !COMP.on)
    for (const rp of remotePlayers.values()) if (rp.tgt && rp.tgt.b) out.add(rp.tgt.b);
  // my own match has only just ended: the others' last positions still say they are playing
  if (performance.now() < SPEC.overT) out.delete(SPEC.over);
  return out;
}
function venueLive(key) { return liveVenues().has(key); }

// ---- the rope itself: posts and two lines, drawn in one go each ----
const ropePostM = new THREE.MeshLambertMaterial({ color: 0xf2f2f0 });
const ropeLineM = new THREE.MeshLambertMaterial({ color: 0xc8372d });
function ropeRing(f) {
  const pts = [], step = 3;
  if (f.round) {
    const n = Math.round(Math.PI * (f.rx + f.rz) / step);
    for (let i = 0; i < n; i++) pts.push([f.cx + Math.cos(i / n * Math.PI * 2) * f.rx, f.cz + Math.sin(i / n * Math.PI * 2) * f.rz]);
  } else {
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [f.cx + a * f.rx, f.cz + b * f.rz]);
    c.forEach(([x, z], i) => {
      const [x2, z2] = c[(i + 1) % 4], n = Math.max(1, Math.round(Math.hypot(x2 - x, z2 - z) / step));
      for (let k = 0; k < n; k++) pts.push([x + (x2 - x) * k / n, z + (z2 - z) * k / n]);
    });
  }
  return pts;
}
function putUpRope(key) {
  const pts = ropeRing(ROPED[key]), g = new THREE.Group(), m = new THREE.Object3D();
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.06, 1.1, 8), ropePostM, pts.length);
  const lines = new THREE.InstancedMesh(new THREE.BoxGeometry(0.04, 0.04, 1), ropeLineM, pts.length * 2);
  pts.forEach(([x, z], i) => {
    m.position.set(x, 0.55, z); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1);
    m.updateMatrix(); posts.setMatrixAt(i, m.matrix);
    const [x2, z2] = pts[(i + 1) % pts.length];
    m.rotation.y = Math.atan2(x2 - x, z2 - z);
    m.scale.z = Math.hypot(x2 - x, z2 - z);
    [0.55, 0.98].forEach((y, k) => {
      m.position.set((x + x2) / 2, y, (z + z2) / 2);
      m.updateMatrix(); lines.setMatrixAt(i * 2 + k, m.matrix);
    });
  });
  posts.castShadow = true;
  g.add(posts, lines);
  scene.add(g);
  ropes.set(key, g);
}
function takeDownRope(key) {
  const g = ropes.get(key);
  scene.remove(g);
  for (const c of g.children) { c.geometry.dispose(); c.dispose(); }
  ropes.delete(key);
}

// ---- nobody gets past it ----
function ropeInside(f, x, z, pad) {
  const dx = Math.abs(x - f.cx), dz = Math.abs(z - f.cz), a = f.rx + pad, b = f.rz + pad;
  return f.round ? (dx / a) ** 2 + (dz / b) ** 2 < 1 : dx < a && dz < b;
}
// the nearest spot outside with room to stand
function ropeEdge(f, x, z, pad) {
  const a = f.rx + pad, b = f.rz + pad, dx = x - f.cx, dz = z - f.cz;
  let near;
  if (f.round) {
    const u = Math.hypot(dx / a, dz / b) || 1e-6;
    near = u < 1e-3 ? [f.cx + a, f.cz] : [f.cx + dx / u, f.cz + dz / u];
  } else if (a - Math.abs(dx) < b - Math.abs(dz)) near = [f.cx + (dx < 0 ? -a : a), z];
  else near = [x, f.cz + (dz < 0 ? -b : b)];
  if (!spotBlocked(...near)) return near;
  const ring = ropeRing({ ...f, rx: a, rz: b }).filter(p => !spotBlocked(...p));
  ring.sort((p, q) => Math.hypot(p[0] - x, p[1] - z) - Math.hypot(q[0] - x, q[1] - z));
  return ring[0] || near;
}
// Called once everyone has moved, before the picture is drawn
function holdBehindRope() {
  if (!net.mode || COMP.on || mg || driving || riding || ferry) return;
  const live = liveVenues();
  if (!live.size) return;
  const pad = PLAYER.radius + 0.05;
  for (const key of live) {
    const f = ROPED[key];
    if (!f || !ropeInside(f, pos.x, pos.z, pad)) continue;
    if (rowing) leaveBoat();
    else if (swimming) exitWater();
    if (!ropeInside(f, pos.x, pos.z, pad)) { ropeWarn(); continue; }
    const [x, z] = ropeEdge(f, pos.x, pos.z, pad + 0.02);
    const deep = Math.hypot(x - pos.x, z - pos.z) > 0.6;
    if (horse) { horse.x = x; horse.z = z; horse.speed = 0; syncHorse(horse); }
    pos.x = x; pos.z = z;
    if (deep) { if (!horse) pos.y = PLAYER.height; vel.y = 0; }
    ropeWarn();
  }
  if (live.has('golf') && !horse)
    for (const rp of remotePlayers.values()) {
      if (!rp.tgt || rp.tgt.b !== 'golf') continue;
      const dx = pos.x - rp.cur.x, dz = pos.z - rp.cur.z, d = Math.hypot(dx, dz);
      if (d >= GOLF_ROOM) continue;
      const k = d > 0.01 ? GOLF_ROOM / d : 0, x = k ? rp.cur.x + dx * k : rp.cur.x + GOLF_ROOM, z = k ? rp.cur.z + dz * k : rp.cur.z;
      if (!spotBlocked(x, z)) { pos.x = x; pos.z = z; }
    }
}
function ropeWarn() {
  if (performance.now() - SPEC.warned < 6000 || performance.now() < SPEC.overT) return;   // never over my own result
  SPEC.warned = performance.now();
  toast('A match is on — you can watch from behind the rope.');
}

// ==================== sending the picture ====================
const r2 = v => +(+v).toFixed(2);
// something thrown or shot by an AI, for the onlookers to see fly
function showFx(d) { if (net.mode && isLead(COMP.on)) SPEC.fx.push(d); }
function boardRows(c) {
  if (c.goals) return [c.ev.name, [roundTag(c), `First to ${c.target}`].filter(Boolean).join(' · '), [0, 1].map(k => [TEAM_KIT[k].name + roundStars(c, k), k ? c.goals.them : c.goals.us])];
  const text = q => (compEl.querySelector(q) || {}).textContent || '';
  return [text('h3') || c.ev.name, text('.sub'), [...compEl.querySelectorAll('.row')].slice(0, 8).map(r =>
    [...r.children].map(s => s.textContent === 'You' ? myAp.name : s.textContent))];
}
function sendShow(dt) {
  const c = COMP.on;
  if (!c || !isLead(c) || c.phase === 'intro' || playerCount() <= (c.party ? c.party.length : 1)) { SPEC.fx.length = 0; return; }
  if ((SPEC.t -= dt) > 0) return;
  SPEC.t = Math.max(0, SPEC.t + 0.1);
  const d = { t: 'show', ts: poseTime(), k: myActivity(), id: c.ev.id, n: c.field.length,
    ai: c.field.filter(f => f.isAI).map(f => {
      const o = f.mesh || f.av.group, w = f.av ? [...f.av.legs, ...f.av.arms].map(m => r2(m.rotation.x)) : [];
      const at = f.av && f.av.swim, p = at ? [at.x, 0, at.z, at.yaw] : [o.position.x, o.position.y, o.position.z, o.rotation.y];
      return { i: f.no, tm: f.team, p: p.map(r2), w,
               fl: f.flip ? Math.max(0.01, r2(f.flip)) : undefined,
               b: f.ball ? [r2(f.bx), r2(f.bz)] : undefined,
               h: f.kit ? +(f.nocked || f.kit).visible : undefined };   // an arrow or a javelin still in hand
    }) };
  if (SPEC.last) d.end = 1;
  if (c.goals) d.ball = [r2(ball.x), r2(ball.z)];
  if (c.rally) { const r = c.rally; d.rally = [r.x, r.z, r.tx, r.tz, r.t, r.flight].map(r2); }
  if (SPEC.fx.length) { d.fx = SPEC.fx.slice(0, 8); SPEC.fx.length = 0; }
  if (SPEC.n++ % 5 === 0) d.sc = boardRows(c);
  if (net.mode === 'host') hostShow('host', d); else netSend(d);
}
// The last picture before a fixture closes has everybody's result on the board
function showLast(c) {
  renderStandings(c);
  SPEC.t = SPEC.n = 0;
  SPEC.last = 1;
  sendShow(0);
  SPEC.last = 0;
}
// The host passes it on to whoever is free and near enough to be looking
function hostShow(from, d) {
  const f = ROPED[d.k] || { cx: 122, cz: 100 };
  for (const conn of net.conns) {
    if (conn.peer === from || !conn.open) continue;
    const rp = remotePlayers.get(conn.peer);
    if (!rp || !rp.tgt || rp.tgt.b || Math.hypot(rp.cur.x - f.cx, rp.cur.z - f.cz) > SHOW_REACH) continue;
    conn.send({ ...d, from });
  }
  if (from !== 'host') onShow(from, d);
}
// throws and shots by the real players reach onlookers this way too
function hostShowFx(s, from, m) {
  for (const conn of net.conns) {
    const rp = remotePlayers.get(conn.peer);
    if (conn.open && rp && !s.party.includes(conn.peer) && !(rp.tgt && rp.tgt.b)) conn.send({ t: 'showFx', m });
  }
  if (!s.party.includes('host') && !COMP.on) spawnRemoteFx(m);
}

// ==================== seeing it ====================
function onShow(from, d) {
  if (COMP.on || !eventById(d.id)) return;
  let s = shows.get(from);
  if (s && (s.id !== d.id || s.n !== d.n)) { dropShow(from); s = null; }
  if (!s) {
    // somebody else has taken over as the referee: not the same players twice
    for (const [o, was] of [...shows]) if (was.k === d.k) dropShow(o);
    const ev = eventById(d.id);
    shows.set(from, s = { id: d.id, n: d.n, ev, ai: new Map(), props: null, ball: null });
    if (ev.hurdles) s.props = buildEventProps(ev, { path: eventPath(ev), field: { length: d.n } });
  }
  s.k = d.k;
  s.at = performance.now();
  s.stay = d.end ? 6000 : 2500;       // the final board stays up long enough to read
  if (d.sc) s.sc = d.sc;
  s.kick = d.ball || null;
  if (d.rally) { if (!s.rally || s.rally[0] !== d.rally[0] || s.rally[2] !== d.rally[2]) s.rally = d.rally.slice(); }
  else s.rally = null;
  for (const e of d.ai || []) {
    let a = s.ai.get(e.i);
    if (!a) {
      a = makeAIRacer(e.i, s.ev, typeof e.tm === 'number' ? e.tm : undefined);
      a.at = null;
      a.track = newTrack();
      if (s.ev.kind === 'rally') {
        const rk = makeRacketMesh();
        rk.position.set(0, -0.62, 0.02);
        rk.rotation.set(Math.PI - 0.25, 0, -0.8);
        a.av.arms[0].add(rk);
      }
      if (e.b) {
        a.ball = golfBallMesh(new THREE.Color(a.shirt || '#f2f2f0').getHex());
        scene.add(a.ball);
        const club = makeClubMesh();
        club.position.set(0, -0.62, 0.05);
        club.rotation.set(0.25, 0, -0.4);
        a.av.arms[0].add(club);
      }
      s.ai.set(e.i, a);
    }
    a.to = e;
    trackAdd(a.track, { ts: d.ts, v: [...e.p, ...(e.w && e.w.length ? e.w : [0, 0, 0, 0])], veh: 0, p: e }, s.at);
  }
  for (const m of d.fx || []) spawnRemoteFx(m);
}
function dropShow(from) {
  const s = shows.get(from);
  if (!s) return;
  shows.delete(from);
  takeDownBills(s);
  for (const a of s.ai.values()) {
    scene.remove(a.mesh || a.av.group);
    if (a.ball) scene.remove(a.ball);
  }
  for (const p of s.props || []) { scene.remove(p.group); for (const o of p.obs) removeObstacle(o); }
  if (s.ball) scene.remove(s.ball);
  if (s.kick) ball.mesh.position.set(ball.x, ball.r, ball.z);
}
// back on my own: nothing left to watch
function specClear() {
  for (const from of [...shows.keys()]) dropShow(from);
  for (const key of [...ropes.keys()]) takeDownRope(key);
}
function specTick(dt) {
  if (net.mode) sendShow(dt);
  // the ropes
  const live = liveVenues();
  for (const key of live) if (ROPED[key] && !ropes.has(key)) putUpRope(key);
  for (const key of [...ropes.keys()]) if (!live.has(key)) takeDownRope(key);
  // the matches
  const now = performance.now();
  for (const [from, s] of [...shows]) if (COMP.on || !net.mode || now - s.at > s.stay) dropShow(from);
  // the jumps I was shown landing: the pit is raked once they have finished
  if (sandMarks.length && !COMP.on && !live.has('longjump')) clearSandMarks();
  const k = Math.min(1, dt * 10);
  for (const s of shows.values()) {
    for (const a of s.ai.values()) {
      const o = a.mesh || a.av.group, j = a.seen ? k : 1;
      a.seen = true;
      const e = trackPlay(a.track, clock.oldTime, dt);
      const at = a.track.out;
      o.position.set(at[0], at[1], at[2]);
      o.rotation.y = at[3];
      if (s.ev.mode === 'swim') swimPose(a.av, a.walk += dt, POOL.surface, flipSeen(a, e.fl, dt));      // only where they are is sent
      else if (a.av) {
        [...a.av.legs, ...a.av.arms].forEach((m, i) => { m.rotation.x = at[4 + i]; });
        clearHead(a.av);
      }
      if (a.kit) holdKit(a, a.to.h !== 0);
      if (a.ball && a.to.b) {
        const b = a.ball.position;
        b.x += (a.to.b[0] - b.x) * j; b.z += (a.to.b[1] - b.z) * j; b.y = golfBallY(b.x, b.z);
      }
    }
    if (s.kick) {
      const b = s.shown || (s.shown = s.kick.slice());
      b[0] += (s.kick[0] - b[0]) * k; b[1] += (s.kick[1] - b[1]) * k;
      ball.mesh.position.set(b[0], ball.r, b[1]);
    }
    if (s.rally) {
      if (!s.ball) {
        s.ball = tennisBallMesh();
        scene.add(s.ball);
      }
      const r = s.rally;
      r[4] += dt;
      const u = Math.min(1, r[4] / r[5]);
      s.ball.position.set(r[0] + (r[2] - r[0]) * u, 0.3 + Math.sin(u * Math.PI) * 1.9, r[1] + (r[3] - r[1]) * u);
    }
    if (s.ball) s.ball.visible = !!s.rally;
  }
  if (shows.size && !COMP.on) { updateJavelinFlights(dt); updateAiArrows(dt); }
  // one pair of billboards to a venue, however many are playing there
  const billed = new Set();
  for (const s of shows.values()) {
    if (!s.sc || billed.has(s.k)) { takeDownBills(s); continue; }
    billed.add(s.k);
    if (!s.bill) putUpBills(s);
    paintBills(s);
  }
}

// ==================== the billboards ====================
// A big two-sided scoreboard on each side of the venue, just outside the rope.
// They belong to the picture onlookers are sent, so nobody playing ever sees one.
const BILL = { w: 5.6, h: 3.4, low: 2.5 };
const LINKS = box(GOLF_BOUNDS.x0, GOLF_BOUNDS.x1, GOLF_BOUNDS.z0, GOLF_BOUNDS.z1);
const billPostM = new THREE.MeshLambertMaterial({ color: 0x4a3420 });
function billFree(x, z, yaw, w) {
  for (const t of [-1, -0.5, 0, 0.5, 1]) {
    const px = x + Math.cos(yaw) * t * w / 2, pz = z - Math.sin(yaw) * t * w / 2;
    if (spotBlocked(px, pz)) return false;
    if (roadRects.some(r => px > r.minX - 0.5 && px < r.maxX + 0.5 && pz > r.minZ - 0.5 && pz < r.maxZ + 0.5)) return false;
    for (const f of Object.values(ROPED)) if (ropeInside(f, px, pz, 0.2)) return false;   // not on anyone's pitch
  }
  return true;
}
// Room for a board on each side of the venue, as near the middle as it will go
function billSpots(f, w) {
  if (f === LINKS) return [[88, 69.3, 0, 0], [134, 142, 0, 0]];   // in the rough at either end: round the box is street and river
  const out = [];
  for (const [ax, az] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    const yaw = ax ? Math.PI / 2 : 0, along = (ax ? f.rz : f.rx) * 0.9;
    find: for (const gap of [1.4, 2.6, 4])
      for (let s = 0; s <= along; s += 1.5)
        for (const k of s ? [s, -s] : [0]) {
          const x = f.cx + ax * (f.rx + gap) + (ax ? 0 : k), z = f.cz + az * (f.rz + gap) + (ax ? k : 0);
          if (billFree(x, z, yaw, w)) { out.push([x, z, yaw, s]); break find; }
        }
  }
  // two is plenty: facing each other across the venue if they can
  const pair = (a, b) => out.filter(o => (o[2] === 0) === a).length >= b;
  return pair(true, 2) ? out.filter(o => o[2] === 0) : pair(false, 2) ? out.filter(o => o[2]) : out.slice(0, 2);
}
function putUpBills(s) {
  const cv = document.createElement('canvas');
  cv.width = 672; cv.height = 408;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.MeshBasicMaterial({ map: tex });
  const group = new THREE.Group();
  // the long jump is inside the running track, so its boards go outside that;
  // the bigger the venue, the bigger the board, to be read from the far side
  const f = s.k === 'longjump' ? ROPED.track : ROPED[s.k] || LINKS;
  const size = s.k === 'pool' ? 1 : Math.max(1, Math.min(2.2, Math.max(f.rx, f.rz) / 11));
  for (const [x, z, yaw] of billSpots(f, BILL.w * size)) {
    const b = new THREE.Group(), mid = BILL.low + BILL.h / 2;
    const add = (geo, m, px, py, pz, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.rotation.y = ry; b.add(o); return o; };
    add(new THREE.BoxGeometry(BILL.w + 0.2, BILL.h + 0.2, 0.12), billPostM, 0, mid, 0).castShadow = true;
    for (const side of [-1, 1]) {
      add(new THREE.BoxGeometry(0.16, mid, 0.16), billPostM, side * (BILL.w / 2 - 0.5), mid / 2, 0).castShadow = true;
      add(new THREE.PlaneGeometry(BILL.w, BILL.h), face, 0, mid, side * 0.07, side < 0 ? Math.PI : 0);
    }
    b.position.set(x, BILL.low * (1 - size) * 0.7, z);   // bigger, but not so much higher
    b.scale.setScalar(size);
    b.rotation.y = yaw;
    group.add(b);
  }
  scene.add(group);
  s.bill = { cv, tex, face, group, said: '' };
}
function takeDownBills(s) {
  if (!s.bill) return;
  scene.remove(s.bill.group);
  s.bill.group.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  s.bill.tex.dispose();
  s.bill.face.dispose();
  s.bill = null;
}
// Repainted only when the score has actually changed
function paintBills(s) {
  const said = JSON.stringify(s.sc);
  if (said === s.bill.said) return;
  s.bill.said = said;
  const c = s.bill.cv.getContext('2d'), [name, sub, rows] = s.sc;
  const W = 672, H = 408;
  c.fillStyle = '#1d1710'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#8a2a22'; c.fillRect(0, 0, W, 84);
  c.textBaseline = 'middle';
  c.fillStyle = '#fff'; c.font = 'bold 44px Georgia, serif'; c.textAlign = 'left';
  c.fillText(name, 24, 44, W - 170);
  c.font = 'bold 28px Georgia, serif'; c.textAlign = 'right';
  c.fillText('LIVE', W - 24, 44);
  c.beginPath(); c.arc(W - 112, 43, 9, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#c9b88e'; c.font = '26px Georgia, serif'; c.textAlign = 'left';
  c.fillText(sub, 24, 110, W - 48);
  const show = rows.slice(0, 6), top = sub ? 134 : 100, each = Math.min(104, (H - top - 10) / Math.max(1, show.length));
  show.forEach((r, i) => {
    const y = top + each * (i + 0.5), size = Math.round(Math.min(58, each * 0.72));
    c.font = `bold ${size}px Georgia, serif`;
    c.fillStyle = i ? '#f0e2c0' : '#ffd435';
    c.textAlign = 'left'; c.fillText(r[0], 24, y, W - 230);
    c.textAlign = 'right'; c.fillText(r[1], W - 24, y, 180);
  });
  s.bill.tex.needsUpdate = true;
}
