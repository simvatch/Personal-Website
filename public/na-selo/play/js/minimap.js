// minimap.js — Minimap and main-quest objective tracker
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

// ---------- Minimap (bottom right, points toward the current main objective) ----------
const mmCanvas = document.getElementById('minimap');
const mmCtx = mmCanvas.getContext('2d');
const mapLabel = document.getElementById('mapLabel');

// Where should the player head for the main story right now?
function mainQuestTarget() {
  for (const q of quests) {
    if (!q.main) continue;
    if (q.state === 'ready') {
      const t = q.turnin.group.position;
      return { x: t.x, z: t.z, q };
    }
    if (q.state === 'active') {
      if (q.id === 'riddle') {
        for (const [n] of riddleClueNPCs)
          if (!riddleHeard.has(n)) return { x: n.group.position.x, z: n.group.position.z, q };
        // all three clues heard — the map stops helping; work the answer out yourself
        return { x: null, z: null, q };
      }
      if (q.id === 'lamplight') {
        const L = lampDefs.find(l => l.color === lampSeq[lampProg]);
        if (L) return { x: L.x, z: L.z, q };
      }
      let bx = null, bz = 0, bd = Infinity;
      for (const p of points) {
        if (p.questId !== q.id || p.taken || !pointLive(p, q)) continue;
        const d = Math.hypot(pos.x - p.x, pos.z - p.z);
        if (d < bd) { bd = d; bx = p.x; bz = p.z; }
      }
      if (bx !== null) return { x: bx, z: bz, q };
      return { x: q.giver.group.position.x, z: q.giver.group.position.z, q };
    }
  }
  for (const q of quests)
    if (q.main && questAvailable(q))
      return { x: q.giver.group.position.x, z: q.giver.group.position.z, q };
  return null;
}

function drawMinimap() {
  // The whole world at once: village, boulder hill and the sports park all fit,
  // so the map never scrolls — where you are is always somewhere on this picture.
  // centred to fit the full extent of the roads (x -99..232, z -112..160,
  // covering the far-flung car parks and the river's eastern run alike)
  const s = 0.58, C = mmCanvas.width / 2, cx = 67, cz = 24;
  const toX = wx => C + (wx - cx) * s;
  const toY = wz => C - (wz - cz) * s;
  const rect = (x, z, w, d, col) => {
    mmCtx.fillStyle = col;
    mmCtx.fillRect(toX(x), toY(z + d), w * s, d * s);
  };
  const oval = (x, z, rx, rz, col) => {
    mmCtx.fillStyle = col;
    mmCtx.beginPath();
    mmCtx.ellipse(toX(x), toY(z), rx * s, rz * s, 0, 0, Math.PI * 2);
    mmCtx.fill();
  };
  mmCtx.fillStyle = 'rgba(36,50,26,0.95)';
  mmCtx.fillRect(0, 0, mmCanvas.width, mmCanvas.height);
  // plaza + market paving
  rect(-19, -19, 38, 38, '#57503c');
  rect(42, -10, 20, 20, '#57503c');
  // restaurant district: courtyard paving, the lane in, and the six restaurants
  rect(40.5, 42.5, 15, 15, '#57503c');
  rect(0, 53, 40, 4, '#57503c');
  rect(32.5, 59, 7, 6, '#3c8a48');   // trattoria roma
  rect(56.5, 59, 7, 6, '#2a2a2e');   // sakura sushi
  rect(43, 59, 10, 7, '#c85a8a');   // the outfit shop
  rect(33, 46.5, 6, 7, '#b03028');   // golden dragon
  rect(57, 46.5, 6, 7, '#d97a3c');   // taste of delhi
  rect(32.5, 35, 7, 6, '#8a4a2a');   // ranch house burgers
  rect(56.5, 35, 7, 6, '#3c6ea0');   // the catch
  // hedge maze
  rect(38, -66, 30, 30, '#2e5a30');
  // boulder hill, drawn as its terraces so it reads as high ground
  const band = Math.ceil(HILL.tiers / 4);
  for (let t = 0, i = 0; t <= HILL.tiers; t += band, i++) {
    const half = HILL.baseHalf - t * HILL.inset;
    rect(HILL.x - half, HILL.z - half, half * 2, half * 2,
         ['#6b7a55', '#7d8a62', '#93a074', '#a8b184'][i] || '#b8c091');
  }
  // ---- the sports park, so the east half of the map means something ----
  oval(HTRACK.x, HTRACK.z, HTRACK.rx, HTRACK.rz, '#4a8438');   // racecourse
  oval(ATH.x, ATH.z, ATH.rx, ATH.rz, '#a8422e');               // athletics track
  oval(ATH.x, ATH.z, ATH.rx - ATH.w, ATH.rz - ATH.w, '#54923f');
  // the rowing lake is a rectangular regatta course, not an oval: drawing it
  // with rx/rz it does not have left it invisible on the map entirely
  rect(LAKE.x - LAKE.hw, LAKE.z - LAKE.hd, LAKE.hw * 2, LAKE.hd * 2, '#2f6f9e');
  rect(PITCH.x - PITCH.hw, PITCH.z - PITCH.hd, PITCH.hw * 2, PITCH.hd * 2, '#54923f');
  rect(SCHOOL.x - SCHOOL.hw, SCHOOL.z - SCHOOL.hd, SCHOOL.hw * 2, SCHOOL.hd * 2, '#d9c48a');
  rect(STABLE.x - 12, STABLE.z - 4.5, 24, 9, '#8a4a32');       // stables
  rect(POOL.x - POOL.hw, POOL.z - POOL.hd, POOL.hw * 2, POOL.hd * 2, '#2f9ec4');
  for (const [tx, tz] of TENNIS) rect(tx - 10, tz - 17, 20, 34, '#b0653c');
  // the links: rough, fairways, greens, water
  mmCtx.fillStyle = '#7f8f48';
  mmCtx.beginPath();
  for (const [x, z] of [[31, 79.6], [79.8, 79.6], [79.8, 66.9], [143.4, 66.9], [143.4, 150.8], [90, 137.5], [31, 99]]) mmCtx.lineTo(toX(x), toY(z));
  mmCtx.fill();
  mmCtx.strokeStyle = '#5fa040'; mmCtx.lineWidth = 7 * s; mmCtx.lineCap = mmCtx.lineJoin = 'round';
  mmCtx.beginPath();
  for (const h of GOLF) { mmCtx.moveTo(toX(h.tee[0]), toY(h.tee[1])); mmCtx.lineTo(toX(h.bend[0]), toY(h.bend[1])); mmCtx.lineTo(toX(h.cup[0]), toY(h.cup[1])); }
  mmCtx.stroke();
  mmCtx.lineCap = 'butt';
  for (const h of GOLF) oval(h.cup[0], h.cup[1], 3.5, 3.5, '#9bd67a');
  for (const [x, z, rx, rz] of GOLF_PONDS) oval(x, z, rx, rz, '#2f6f9e');
  // roads, each with its pavements
  for (const r of STREET.ways) if (!r.round) rect(r.minX - 2.4, r.minZ - 2.4, r.maxX - r.minX + 4.8, r.maxZ - r.minZ + 4.8, '#a89f8a');
  oval(ROUNDABOUT.x, ROUNDABOUT.z, ROUNDABOUT.r + 2.4, ROUNDABOUT.r + 2.4, '#a89f8a');
  oval(ROUNDABOUT.x, ROUNDABOUT.z, ROUNDABOUT.r, ROUNDABOUT.r, '#71717a');
  for (const r of roadRects) if (!r.round)
    mmCtx.fillRect(toX(r.minX), toY(r.maxZ), (r.maxX - r.minX) * s, (r.maxZ - r.minZ) * s);
  oval(ROUNDABOUT.x, ROUNDABOUT.z, ROUNDABOUT.island, ROUNDABOUT.island, '#5fa040');
  // the founder's river: a pale dry bed until the spring is cleared, then water
  mmCtx.strokeStyle = RIVER.flowing ? '#1d4f78' : '#8d8a7e';
  mmCtx.lineWidth = RIVER.flowing ? 2.6 : 1.8;
  mmCtx.lineJoin = 'round';
  mmCtx.beginPath();
  RIVER.path.forEach(([x, z], i) => (i ? mmCtx.lineTo(toX(x), toY(z)) : mmCtx.moveTo(toX(x), toY(z))));
  mmCtx.stroke();
  if (RIVER.flowing) {
    for (const st of FERRY.stops) {           // the six landings
      mmCtx.fillStyle = '#e8dcc0';
      mmCtx.fillRect(toX(st.jx) - 2, toY(st.jz) - 2, 4, 4);
    }
    for (const f of FERRY.boats) {            // and wherever the launches are
      if (!f.mesh.visible) continue;          // the water has not reached it yet
      mmCtx.fillStyle = '#48a848';
      mmCtx.beginPath();
      mmCtx.arc(toX(f.x), toY(f.z), 2.2, 0, Math.PI * 2);
      mmCtx.fill();
    }
  }
  // home (the teal house), and your father's bungalow out at the park
  rect(-50.5, -34, 9, 8, '#2aa198');
  rect(BUNGALOW.x - 5, BUNGALOW.z - 4, 10, 8, '#b03028');
  // the well
  mmCtx.fillStyle = '#b8c4d0';
  mmCtx.beginPath(); mmCtx.arc(toX(0), toY(0), 2.2, 0, Math.PI * 2); mmCtx.fill();

  const tgt = mainQuestTarget();
  const px = toX(pos.x), py = toY(pos.z);
  if (tgt && tgt.x !== null) {
    // pulsing objective dot
    const tx = toX(tgt.x), ty = toY(tgt.z);
    mmCtx.fillStyle = '#ff4040';
    mmCtx.beginPath();
    mmCtx.arc(tx, ty, 3 + Math.sin(performance.now() / 240) * 1.2, 0, Math.PI * 2);
    mmCtx.fill();
    // orange arrow around the player pointing the way
    const dx = tx - px, dy = ty - py;
    if (Math.hypot(dx, dy) > 13) {
      const ang = Math.atan2(dy, dx);
      mmCtx.save();
      mmCtx.translate(px + Math.cos(ang) * 11, py + Math.sin(ang) * 11);
      mmCtx.rotate(ang);
      mmCtx.fillStyle = '#ff9440';
      mmCtx.beginPath();
      mmCtx.moveTo(5.5, 0); mmCtx.lineTo(-2.5, 3.6); mmCtx.lineTo(-2.5, -3.6);
      mmCtx.closePath(); mmCtx.fill();
      mmCtx.restore();
    }
  }
  mpMapDots(toX, toY);
  townMapDots(toX, toY);
  // the time, in the corner the river leaves empty
  mmCtx.font = 'bold 13px Georgia, serif';
  mmCtx.textAlign = 'left';
  mmCtx.textBaseline = 'alphabetic';
  mmCtx.fillStyle = DAY.night > 0.5 ? '#b9c8ff' : '#ffe9a0';
  mmCtx.fillText(DAY.label(), 8, mmCanvas.height - 9);
  // the player, as a heading arrow
  mmCtx.save();
  mmCtx.translate(px, py);
  const heading = rowing ? boat.yaw + Math.PI : yaw;   // a rower looks back, but the boat goes ahead
  mmCtx.rotate(Math.atan2(Math.cos(heading), -Math.sin(heading)));
  mmCtx.fillStyle = '#ffffff';
  mmCtx.beginPath();
  mmCtx.moveTo(6, 0); mmCtx.lineTo(-4, 4); mmCtx.lineTo(-2.5, 0); mmCtx.lineTo(-4, -4);
  mmCtx.closePath(); mmCtx.fill();
  mmCtx.restore();

  if (!tgt) mapLabel.textContent = 'Story complete — enjoy the festival!';
  else if (tgt.x === null) mapLabel.textContent = `➤ ${tgt.q.title} — solve it yourself`;
  else mapLabel.textContent = `➤ ${tgt.q.title}`;
}
