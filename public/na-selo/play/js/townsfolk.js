// townsfolk.js — People out walking on the pavements, and the eight errands they bring
// Part of Na Selo. Files share one global scope and load in order (see index.html).
//
// 1. the walking routes, worked out from the pavements in streets.js
// 2. the people
// 3. the side quests: Restaurant Row is in five of the eight, and all of them
//    ask for more than fetching something once
//
// Villagers and quest finds are saved by their place in `npcs` and `points`, so
// this file comes after every other that adds to either, and anything new here
// goes at the end of its list.
'use strict';

// ==================== 1. where people walk ====================
const PATHS = (() => {
  const nodes = [], buckets = new Map();
  let built = false;
  const key = (x, z) => Math.floor(x / 2) + ',' + Math.floor(z / 2);
  function around(x, z, r) {
    const out = [], n = Math.ceil(r / 2), a = Math.floor(x / 2), b = Math.floor(z / 2);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++)
      for (const k of buckets.get((a + i) + ',' + (b + j)) || []) if (Math.hypot(nodes[k].x - x, nodes[k].z - z) <= r) out.push(k);
    return out;
  }
  function node(x, z) {
    nodes.push({ x, z, to: [] });
    const k = key(x, z);
    (buckets.get(k) || buckets.set(k, []).get(k)).push(nodes.length - 1);
    return nodes.length - 1;
  }
  const paved = (x, z) => STREET.kindAt(x, z) >= 2;
  // The network has to come out the same for everybody, so what can be moved about
  // (cars, horses) does not count. Sorted into squares, there is little to look through.
  const CELL = 4, grid = new Map();
  function gridUp() {
    const cars = new Set(worldCars.map(c => c.obstacle)), at = v => Math.floor(v / CELL);
    for (const o of obstacles) {
      if (o.horse || cars.has(o) || o.minY > 1.5) continue;
      for (let i = at(o.minX - 0.5); i <= at(o.maxX + 0.5); i++) for (let j = at(o.minZ - 0.5); j <= at(o.maxZ + 0.5); j++) {
        const k = i * 1000 + j;
        (grid.get(k) || grid.set(k, []).get(k)).push(o);
      }
    }
  }
  function fixedBlocked(x, z) {
    for (const o of grid.get(Math.floor(x / CELL) * 1000 + Math.floor(z / CELL)) || []) {
      const dx = x - Math.max(o.minX, Math.min(x, o.maxX)), dz = z - Math.max(o.minZ, Math.min(z, o.maxZ));
      if (dx * dx + dz * dz < 0.1296) return true;
    }
    return false;
  }
  const roomy = (x, z) => paved(x, z) && paved(x + 0.25, z) && paved(x - 0.25, z) && paved(x, z + 0.25) && paved(x, z - 0.25) && !fixedBlocked(x, z);
  // roads with traffic on them are only crossed at the lights
  const busyRoad = (x, z) => [[outerRoute, 3.4], [innerRoute, 3.4], [parkRoute, 4.7], [parkLoopRoute, 4.1]].some(([{ R }, w]) => {
    const inX = x > R.x0 - w && x < R.x1 + w, inZ = z > R.z0 - w && z < R.z1 + w;
    return (inX && (Math.abs(z - R.z0) < w || Math.abs(z - R.z1) < w)) || (inZ && (Math.abs(x - R.x0) < w || Math.abs(x - R.x1) < w));
  });
  function open(a, b, onRoad) {
    const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / 0.3);
    for (let i = 0; i <= n; i++) {
      const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n;
      if (fixedBlocked(x, z) || (onRoad ? busyRoad(x, z) : !paved(x, z))) return false;
    }
    return true;
  }
  function join(i, j, kind = 0) {
    if (i === j || nodes[i].to.some(e => e.k === j)) return;
    nodes[i].to.push({ k: j, kind });
    nodes[j].to.push({ k: i, kind });
  }
  function line(ax, az, bx, bz) {
    const len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len;
    let last = -1, gap = 0;
    for (let s = 0; s <= len; s += 1.2) {
      const x = ax + ux * s, z = az + uz * s;
      let at = -1;
      for (const o of [0, -0.4, 0.4, -0.75, 0.75]) {
        const px = x - uz * o, pz = z + ux * o;
        if (!roomy(px, pz)) continue;
        const same = around(px, pz, 0.45);
        at = same.length ? same[0] : node(px, pz);
        break;
      }
      if (at < 0) { gap += 1.2; continue; }
      if (last >= 0) {
        if (gap < 3 && open(nodes[last], nodes[at])) join(last, at);
        else if (gap < 15 && open(nodes[last], nodes[at], true)) join(last, at, 1);   // over a quiet side road
      }
      last = at;
      gap = 0;
    }
  }
  // the lights: where to stand on either side, and the middle of the road between
  const LIGHTS = [[0, -28, 1], [0, 28, 1], [28, 0, 0], [-28, 0, 0], [0, -74, 1], [0, 74, 1], [74, 0, 0], [-72, 0, 0]];
  function build() {
    if (built) return;
    built = true;
    gridUp();
    for (const r of STREET.ways) {
      const e = 1.2, x0 = r.minX - e, x1 = r.maxX + e, z0 = r.minZ - e, z1 = r.maxZ + e;
      line(x0, z0, x1, z0); line(x0, z1, x1, z1); line(x0, z0, x0, z1); line(x1, z0, x1, z1);
    }
    line(4, 55.4, 70, 55.4);
    for (const z of [43.4, 46.9, 57.2]) line(40.2, z, 56, z);
    for (const x of [40.9, 44.6, 51.6, 55.2]) line(x, 42.2, x, 58);
    nodes.forEach((n, i) => { for (const j of around(n.x, n.z, 1.75)) if (j > i && open(n, nodes[j])) join(i, j); });
    for (const [x, z, acrossZ] of LIGHTS) {
      const ends = [-1, 1].map(s => {
        const px = acrossZ ? x : x + s * 4.2, pz = acrossZ ? z + s * 4.2 : z, near = around(px, pz, 5.6), at = node(px, pz);
        for (const j of near) if (open(nodes[at], nodes[j], true)) join(at, j, 1);
        return at;
      });
      if (nodes[ends[0]].to.length && nodes[ends[1]].to.length) join(ends[0], ends[1], 2);
    }
    // Trees and road ends cut the pavements into lengths. Tie those together: a few
    // steps over the grass (0), or over a road without lights once it is clear (3)
    const group = nodes.map((n, i) => i), top = i => { while (group[i] !== i) i = group[i] = group[group[i]]; return i; };
    nodes.forEach((n, i) => n.to.forEach(e => { group[top(i)] = top(e.k); }));
    const ties = [];
    nodes.forEach((n, i) => { for (const j of around(n.x, n.z, 11.5)) if (j > i && top(i) !== top(j)) ties.push([Math.hypot(n.x - nodes[j].x, n.z - nodes[j].z), i, j]); });
    ties.sort((a, b) => a[0] - b[0]);
    for (const [d, i, j] of ties) {
      if (top(i) === top(j)) continue;
      const a = nodes[i], b = nodes[j], steps = Math.ceil(d / 0.3);
      let ok = true, road = false;
      for (let s = 0; ok && s <= steps; s++) {
        const x = a.x + (b.x - a.x) * s / steps, z = a.z + (b.z - a.z) * s / steps, k = STREET.kindAt(x, z);
        if (k === 1) road = true;
        ok = !fixedBlocked(x, z) && (k > 0 || d < 4.5);
      }
      if (!ok) continue;
      join(i, j, road ? 3 : 0);
      group[top(i)] = top(j);
    }
    // keep the one big network; an island of paving would trap somebody
    const mark = new Array(nodes.length).fill(-1);
    let best = 0, size = 0;
    nodes.forEach((n, i) => {
      if (mark[i] >= 0) return;
      const todo = [i];
      let c = 0;
      mark[i] = i;
      while (todo.length) { const k = todo.pop(); c++; for (const e of nodes[k].to) if (mark[e.k] < 0) { mark[e.k] = i; todo.push(e.k); } }
      if (c > size) { size = c; best = i; }
    });
    nodes.forEach((n, i) => { n.on = mark[i] === best; });
    grid.clear();
  }
  function nearest(x, z) {
    let b = -1, d = Infinity;
    nodes.forEach((n, i) => { if (!n.on) return; const e = Math.hypot(n.x - x, n.z - z); if (e < d) { d = e; b = i; } });
    return b;
  }
  // The shortest way on foot, keeping off the crossings with lights
  function route(from, to) {
    const cost = new Map([[from, 0]]), back = new Map(), todo = new Set([from]);
    while (todo.size) {
      let k = -1;
      for (const i of todo) if (k < 0 || cost.get(i) < cost.get(k)) k = i;
      todo.delete(k);
      if (k === to) break;
      for (const e of nodes[k].to) {
        const c = cost.get(k) + Math.hypot(nodes[e.k].x - nodes[k].x, nodes[e.k].z - nodes[k].z) + (e.kind === 2 ? 400 : e.kind === 3 ? 60 : 0);
        if (c < (cost.has(e.k) ? cost.get(e.k) : Infinity)) { cost.set(e.k, c); back.set(e.k, k); todo.add(e.k); }
      }
    }
    const out = [to];
    while (out[0] !== from) { if (!back.has(out[0])) return []; out.unshift(back.get(out[0])); }
    return out;
  }
  return { nodes, build, nearest, route, paved };
})();

// Seconds into the sixteen-second round of the traffic lights: red from 10.5
function lightsAt() { return vehNet.on && net.mode === 'client' ? vehNet.cyc : townTime() % 16; }

// ---------- the clock everybody in a lobby walks by ----------
// Who goes where, and when, is worked out from this clock and from dice that fall
// the same for everybody. So the villagers are in the same places on every screen,
// and all the host has to send is the time.
let townOff = 0;
function townTime() { return clock.elapsedTime + townOff; }
function townSync(t) {
  if (typeof t !== 'number' || !isFinite(t)) return;     // most messages leave it out, and an older version of the game does not send it
  if (Math.abs(t - townTime()) > 0.3) townOff = t - clock.elapsedTime;
}
// Could I see somebody at (x, z) come or go?
function inMyView(x, z) {
  const dx = x - pos.x, dz = z - pos.z, d = Math.hypot(dx, dz);
  if (d > 100) return false;
  return d < 25 || (-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / d > 0.25;
}

// ---------- a stroll: along the pavement, now and then round a corner ----------
function nextStep(w) {
  const retry = w.again >= 0 && PATHS.nodes[w.at].to.find(e => e.k === w.again);
  if (retry) { w.again = -1; w.from = w.at; setCourse(w, retry); return; }
  if (!w.tight) w.again = undefined;
  const e = pickStep(w, Math.random);
  if (!e) return;
  w.from = w.at;
  setCourse(w, e);
}
function pickStep(w, dice) {
  const N = PATHS.nodes, here = N[w.at], from = w.from >= 0 ? N[w.from] : null;
  let options = here.to.filter(e => e.k !== w.from && N[e.k].on);
  // people keep to their own part of town
  const a = w.area;
  if (a) {
    const off = k => Math.hypot(N[k].x - a[0], N[k].z - a[1]);
    let inside = options.filter(e => off(e.k) < a[2]);
    if (!inside.length) inside = here.to.filter(e => N[e.k].on && off(e.k) < a[2]);     // the edge of it: turn round
    // somehow outside: back the shortest way
    if (!inside.length) { const k = PATHS.route(w.at, PATHS.nearest(a[0], a[1]))[1]; inside = here.to.filter(e => e.k === k); }
    if (inside.length) options = inside;
  }
  if (!options.length) options = here.to.filter(e => N[e.k].on);
  if (!options.length) return null;
  const dx = from ? here.x - from.x : 0, dz = from ? here.z - from.z : 0, dl = Math.hypot(dx, dz) || 1;
  let best = null, top = -Infinity;
  for (const e of options) {
    const n = N[e.k], ex = n.x - here.x, ez = n.z - here.z, el = Math.hypot(ex, ez) || 1;
    const s = (dx * ex + dz * ez) / (dl * el) + dice() * 0.75 - (e.kind >= 2 ? 0.3 : 0);
    if (s > top) { top = s; best = e; }
  }
  return best;
}
function setCourse(w, e) {
  const a = PATHS.nodes[w.from], b = PATHS.nodes[e.k], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
  w.at = e.k;
  w.kind = e.kind;
  // keep left, so that two people meeting do not walk through each other
  const x = b.x + (b.z - a.z) / l * 0.38, z = b.z - (b.x - a.x) / l * 0.38;
  const side = e.kind === 0 && !w.tight && PATHS.paved(x, z) && !npcBlocked(x, z) && !(w.x !== undefined &&
    (npcBlocked(w.x + (x - w.x) * 0.35, w.z + (z - w.z) * 0.35, true) || npcBlocked(w.x + (x - w.x) * 0.7, w.z + (z - w.z) * 0.7, true)));   // a post on the way
  if (w.tight) w.tight--;
  w.x = side ? x : b.x;
  w.z = side ? z : b.z;
}
// Something on wheels in the way?
function wheelsAhead(x, z) {
  return vehicles.some(v => !v.hidden && Math.hypot(v.mesh.position.x - x, v.mesh.position.z - z) < (v.isBus ? 3.5 : 2.4))
      || worldCars.some(c => !c.away && Math.hypot(c.x - x, c.z - z) < 2.3);
}
function turnBack(w) {                            // give up and go back the way they came
  w.stuck = 0;
  // Caught on a post or a corner? The middle of the pavement is always clear, so
  // from there try the same way once more before giving up on it
  w.again = w.again === undefined && w.from >= 0 ? w.at : -1;
  w.tight = 3;
  const back = w.from < 0 ? w.at : w.from;
  w.from = w.at;
  w.at = back;
  w.kind = 0;
  w.x = PATHS.nodes[back].x;
  w.z = PATHS.nodes[back].z;
}
function stroll(n, dt) {
  const w = n.walk, g = n.group.position;
  if (w.at === undefined || w.at < 0) return false;
  if (w.pause > 0) { w.pause -= dt; return false; }
  const dx = w.x - g.x, dz = w.z - g.z, d = Math.hypot(dx, dz);
  if (d < 0.12) {
    w.busy = false;
    nextStep(w);
    if (w.kind < 2 && Math.random() < 0.006) w.pause = 2 + Math.random() * 4;   // a look in a window
    return true;
  }
  if (w.kind === 2 && !w.busy) {               // wait for red, with time enough to get over
    const c = lightsAt();
    w.yaw = Math.atan2(dx, dz);
    if (c < 10.9 || c > 11.9 || wheelsAhead(g.x + dx / d * 2.4, g.z + dz / d * 2.4)) return false;
    w.busy = true;
  }
  if (w.kind === 3 && !w.busy) {               // no lights here: look both ways
    w.yaw = Math.atan2(dx, dz);
    const mx = g.x + dx / 2, mz = g.z + dz / 2;
    if (vehicles.some(v => !v.hidden && Math.hypot(v.mesh.position.x - mx, v.mesh.position.z - mz) < 24) || wheelsAhead(mx, mz)) {
      w.stuck = (w.stuck || 0) + dt;
      if (w.stuck > 20) turnBack(w);
      return false;
    }
    w.busy = true;
  }
  const step = Math.min(d, (w.busy ? 2.1 : w.speed) * dt), { x: nx, z: nz } = stepRound(n, dx / d, dz / d, step);
  // (a little slimmer than the paths were measured for, or they catch on corners)
  if (!w.busy && (npcBlocked(nx, nz, true, 0.31) || (nx === g.x && nz === g.z) || (w.kind === 1 && wheelsAhead(g.x + dx / d * 1.2, g.z + dz / d * 1.2)))) {
    w.stuck = (w.stuck || 0) + dt;
    if (w.stuck > 3) turnBack(w);
    return false;
  }
  w.stuck = 0;
  g.x = nx;
  g.z = nz;
  w.yaw = Math.atan2(dx, dz);
  return true;
}
function walkStep(n, dt) { return n.walk.step(n, dt); }   // called from updateNPCs in quests.js

// ---------- a round: the same stroll, by the shared clock ----------
// Some hundreds of metres about their own part of town and home again, with the
// time they ought to be at each corner. They walk it for themselves, stopping for
// whoever is in the way, and make up the time afterwards by stepping out a little.
function planRound(w, seed) {
  const N = PATHS.nodes, dice = mulberry(seed), start = w.at, g = { at: start, from: -1, area: w.area };
  const k = [start], kind = [0], far = [0], when = [0];
  let t = 0, len = 0;
  const go = e => {
    const a = N[g.at], b = N[e.k], d = Math.hypot(b.x - a.x, b.z - a.z);
    if (e.kind === 2) t = Math.ceil((t - 11) / 16) * 16 + 11;        // set off as the light goes red
    else if (e.kind === 3) t += 2;                                   // a look both ways
    len += d;
    t += d / (e.kind >= 2 ? 2.1 : w.speed * 0.97);
    k.push(e.k); kind.push(e.kind); far.push(len); when.push(t);
    if (e.kind < 2 && dice() < 0.006) t += 2 + dice() * 4;           // a look in a window
    g.from = g.at; g.at = e.k;
  };
  while (len < 420 && k.length < 900) { const e = pickStep(g, dice); if (!e) return null; go(e); }
  for (const i of PATHS.route(g.at, start).slice(1)) go(N[g.at].to.find(e => e.k === i));
  if (g.at !== start) return null;
  return { k, kind, far, when, len, time: Math.ceil((t + 1) / 16) * 16 };      // whole turns of the lights
}
function roundAim(w, i) {
  w.i = i;
  w.from = w.round.k[i - 1];
  setCourse(w, { k: w.round.k[i], kind: w.round.kind[i] });
}
function roundStep(n, dt) {
  let moved = false;
  n.walk.left = dt;                    // a long step may go round a corner or two
  for (let i = 0; i < 6 && n.walk.left > 0; i++) moved = roundGo(n, n.walk.left) || moved;
  return moved;
}
function roundGo(n, dt) {
  const w = n.walk, g = n.group.position, R = w.round || (w.round = planRound(w, 4241 + TOWN.walkers.indexOf(n) * 97));
  w.left = 0;
  if (!R) { w.step = stroll; return false; }
  if (!w.i) roundAim(w, 1);
  // where they ought to be by now: `due` is the corner they are making for, `ds` how far round
  const now = townTime() % R.time;
  let due = w.due || 1;
  if (R.when[due - 1] > now) due = 1;
  while (due < R.k.length - 1 && R.when[due] < now) due++;
  w.due = due;
  const pace = R.kind[due] >= 2 ? 2.1 : w.speed * 0.97;
  const ds = Math.max(R.far[due - 1], Math.min(R.far[due], R.far[due] - (R.when[due] - now) * pace));
  const dx = w.x - g.x, dz = w.z - g.z, d = Math.hypot(dx, dz);
  let late = ds - (R.far[w.i] - Math.min(d, R.far[w.i] - R.far[w.i - 1]));
  if (late > R.len / 2) late -= R.len; else if (late < -R.len / 2) late += R.len;
  // a long way out (just joined, or shut in for a while): go there while nobody is looking
  if (Math.abs(late) > 5 && !w.busy && R.kind[due] < 2 && (w.look = (w.look || 0) - dt) <= 0) {
    w.look = 0.5;
    const a = PATHS.nodes[R.k[due - 1]], b = PATHS.nodes[R.k[due]], u = (ds - R.far[due - 1]) / (R.far[due] - R.far[due - 1] || 1);
    const x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u;
    if (!inMyView(g.x, g.z) && !inMyView(x, z) && !npcBlocked(x, z)) {
      g.x = x; g.z = z;
      w.stuck = w.tight = w.tries = 0;
      roundAim(w, due);
      return true;
    }
  }
  if (d < 0.12) {
    w.busy = false;
    w.left = dt;
    if (w.back) { w.back = false; roundAim(w, w.i); }                          // the same way once more, down the middle
    else { w.tries = 0; roundAim(w, w.i < R.k.length - 1 ? w.i + 1 : 1); }
    return true;
  }
  if (late < -1 && !w.busy && !w.back) {        // early: wait a moment, or dawdle if it would be a long one
    if (late > -8) return false;
    dt *= 0.6;
  }
  if (w.kind === 2 && !w.busy) {               // wait for red, with time enough to get over
    const c = lightsAt();
    w.yaw = Math.atan2(dx, dz);
    if (c < 10.9 || c > 11.9 || wheelsAhead(g.x + dx / d * 2.4, g.z + dz / d * 2.4)) return false;
    w.busy = true;
  }
  if (w.kind === 3 && !w.busy) {               // no lights here: look both ways
    w.yaw = Math.atan2(dx, dz);
    const mx = g.x + dx / 2, mz = g.z + dz / 2;
    if (vehicles.some(v => !v.hidden && Math.hypot(v.mesh.position.x - mx, v.mesh.position.z - mz) < 24) || wheelsAhead(mx, mz)) return false;
    w.busy = true;
  }
  const hurry = late > 1 ? 1 + Math.min(0.35, late * 0.08) : 1;
  const fast = w.busy ? 2.1 : w.speed * hurry, step = Math.min(d, fast * dt), { x: nx, z: nz } = stepRound(n, dx / d, dz / d, step);
  // (a little slimmer than the paths were measured for, or they catch on corners)
  if (!w.busy && (npcBlocked(nx, nz, true, 0.31) || (nx === g.x && nz === g.z) || (w.kind === 1 && wheelsAhead(g.x + dx / d * 1.2, g.z + dz / d * 1.2)))) {
    w.stuck = (w.stuck || 0) + dt;
    if (w.stuck > 1.2 + 3 * Math.min(4, w.tries || 0)) {
      // Caught on a post or a corner: a few steps back, and on down the middle
      // of the pavement. If something stands right across it, wait it out.
      w.stuck = 0;
      w.tries = (w.tries || 0) + 1;
      w.tight = 3;
      const p = PATHS.nodes[w.back ? w.at : w.from];
      w.back = !w.back;
      w.kind = 0;
      w.x = p.x; w.z = p.z;
      if (!w.back) roundAim(w, w.i);
    }
    return false;
  }
  w.stuck = 0;
  g.x = nx;
  g.z = nz;
  w.yaw = Math.atan2(dx, dz);
  if (step === d) w.left = dt - step / fast;
  return true;
}

// ---------- pottering about by the same clock ----------
// A dozen spots near home, one after the other, and how long is spent at each
function planPotter(n) {
  const dice = mulberry(977 + npcs.indexOf(n) * 131), spots = [], P = { x: n.home.x, z: n.home.z, r: n.radius, spots, time: 0 };
  let last = P;
  for (let i = 0; i < 12; i++) {
    for (let tries = 0; tries < 12; tries++) {
      const a = dice() * Math.PI * 2, r = 0.8 + dice() * n.radius, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
      if (!strollSpot(last, x, z)) continue;
      spots.push(last = { x, z, from: P.time });
      P.time += r * 2 / 1.3 + 2 + dice() * 4;
      break;
    }
  }
  return P;
}
// the spot they should be at, or on the way to, by now
function potterSpot(n) {
  let P = n.plan;
  if (!P || P.x !== n.home.x || P.z !== n.home.z || P.r !== n.radius) P = n.plan = planPotter(n);
  if (!P.spots.length) return null;
  const now = townTime() % P.time;
  let i = P.spots.length - 1;
  while (i && P.spots[i].from > now) i--;
  return P.spots[i];
}

// ==================== 2. the people ====================
const TOWN = { walkers: [], q: {} };
function walker(x, z, reach, phrase, shirt, look, who, ...lines) {
  const n = buildNPC(x, z, 0, phrase, shirt, { radius: 0, look });
  n.near = 2.7;                                  // only stop when somebody comes right up to them
  n.walk = { step: roundStep, start: [x, z], area: [x, z, reach], speed: 1.15 + (npcs.length % 5) * 0.12, yaw: null, busy: false, at: -1, from: -1, pause: 0 };
  smallTalk(n, who, ...lines);
  TOWN.walkers.push(n);
  return n;
}
// Five the postwoman is looking for
const postFor = {
  ferris: walker(-24, 14, 40, 'Lovely evening for hedges. (E)', 0x5a7a4a, { wear: 'dungarees', hat: 'straw', beard: true, skin: 0xe8b890, hair: 0xd8d4cc, pants: 0x4a5a72 },
    'Ferris', 'I have walked this ring every day for forty years. It has not got any shorter.', 'New slabs! My knees have written to the council to say thank you.'),
  odile: walker(48, 56, 22, 'I could eat all six menus. (E)', 0xc23a34, { wear: 'dress', style: 'bun', lashes: true, skin: 0x744628, hair: 0x1a1210, hold: 'basket' },
    'Odile', 'I walk round the square until I am hungry. It takes about a minute.', 'Sit outside when the string lights come on. Trust me.'),
  bartek: walker(110, 5.7, 34, 'Training. Slowly. (E)', 0xd9a03c, { wear: 'shirt', hat: 'cap', hatColor: 0x2a5ca8, tache: true, skin: 0xe0ac7e, hair: 0x3a2418, pants: 0x3a4a6a },
    'Bartek', 'The coach said to run the avenue. He did not say how fast.', 'If you see the coach, I was running.'),
  ines: walker(-50, 4.2, 22, 'It is quiet out this side. (E)', 0x7a5ca8, { wear: 'dress', style: 'braid', skin: 0xc68a5c, hair: 0x2a1a12 },
    'Ines', 'You can hear the river from here once it is running.', 'I like the west lane best. Nobody hurries on it.'),
  tobias: walker(-4.2, 60, 20, 'North side is the best side. (E)', 0x3c6ea0, { wear: 'shirt', style: 'bald', beard: true, skin: 0xa86c44, hair: 0x9a9a94, pants: 0x4e4436 },
    'Tobias', 'I grew up in that house there, before there was a pavement to stand on.', 'Smell that? Somebody on the Row is doing onions.'),
};
walker(14, 24, 40, 'Morning. Or whatever it is. (E)', 0x9c4a6a, undefined, 'Neighbour', 'I set off for milk an hour ago. It is a good walk, that is all.', 'Mind the kerb, it is new.');
walker(-24, -16, 40, 'No mud on my shoes at last! (E)', 0x4a8a8a, undefined, 'Neighbour', 'Two winters I asked for a pavement here. Two!', 'Kitchen first, then the garden, then a sit down.');
walker(24, -20, 40, 'Off to the market. (E)', 0xa87c3c, undefined, 'Shopper', 'If the pastry chef has honey cakes left, you did not hear it from me.', 'Bus or walk? I always say walk, then I wish I had said bus.');
walker(-32, 24, 40, 'Just stretching my legs. (E)', 0x707c8c, undefined, 'Neighbour', 'Wait for the red light, then cross. The buses do not wait for anybody.', 'They light the lamps at dusk now. The whole ring glows.');
walker(4.2, 44, 26, 'Can you smell that pizza? (E)', 0x3c8a5c, undefined, 'Hungry neighbour', 'I was going home. Then the wind changed.', 'The lane to the Row is the best walk in the village, for the smell alone.');
walker(34, 55.4, 24, 'Table at seven, so I am told. (E)', 0x8a5ca8, undefined, 'Diner', 'I cannot choose between the curry and the noodles. I have been walking about it.', 'My other half says fish. My other half always says fish.');
walker(52, 43.6, 20, 'What are you having? (E)', 0xd97a3c, undefined, 'Diner', 'Ask the cooks inside, not the owners outside. The cooks tell the truth.', 'We come for the lights as much as the food.');
walker(69.8, 36, 40, 'Waiting for the red bus. (E)', 0x4a6a9c, undefined, 'Commuter', 'The red one goes round the outside, the blue one round the middle. Easy.', 'I could have walked there by now. I say that every day.');
walker(-69.8 + 1.2, -30, 40, 'Long way round today. (E)', 0x6a8a3c, undefined, 'Rambler', 'All the way round the ring and home for supper.', 'The car parks out here fill up on match days.');
walker(130, 5.7, 40, 'Big match later! (E)', 0xc85a5a, undefined, 'Supporter', 'I have a scarf for every team. It saves arguing.', 'You can watch most of it from the pavement for nothing.');
walker(144.3, 30, 40, 'I am only here for the café. (E)', 0x5a8a9c, undefined, 'Park visitor', 'They run round and round that track and end up where they started.', 'The café does a good tea. I would not call it a sport, but I am good at it.');
walker(170, -5.7, 34, 'Swimming at noon. (E)', 0x2f9ec4, undefined, 'Swimmer', 'Warm water, cold walk home. Bring a coat.', 'I can do a length. One.');
walker(-40, 70, 40, 'Mind the river bridge. (E)', 0xb06a3c, undefined, 'Rambler', 'Old bridge, that. Older than the road that goes over it.', 'I turn back at the bridge. I always have.');
walker(30, -70, 40, 'Fresh air, no hills. (E)', 0x8a8a4a, undefined, 'Neighbour', 'South side gets the sun all afternoon.', 'Have you done the maze yet? I have been told I am not allowed to help.');

// Those with something to ask
const TQ = {
  odette: buildNPC(51.2, 47.4, Math.PI / 2, 'My readers are hungry for the truth. (E)', 0x3a3a52, { radius: 0, look: { wear: 'dress', style: 'bob', lashes: true, skin: 0xf0c8a4, hair: 0x2a2a30 } }),
  pip:    buildNPC(31, 56.3, Math.PI, 'I have three hot orders and one flat tyre! (E)', 0xe0a63a, { radius: 0, look: { wear: 'shirt', hat: 'cap', hatColor: 0xc23a34, skin: 0xc68a5c, hair: 0x2a1a12, pants: 0x3a4a6a } }),
  bram:   buildNPC(-10.8, -23.5, 0, 'Five of my lamps are out. (E)', 0x4a5a6a, { radius: 0, look: { wear: 'dungarees', hat: 'cap', hatColor: 0x23332f, beard: true, skin: 0xe8b890, hair: 0x9a9a94 } }),
  zlata:  buildNPC(-36, 4.3, 0, 'Nobody makes my stew any more. (E)', 0x8a3a4a, { radius: 0, look: { wear: 'dress', style: 'bun', skin: 0xeec3a0, hair: 0xe4e2dc } }),
  mila:   buildNPC(12.4, 32.4, Math.PI, 'All this clean stone, and no chalk! (E)', 0x48a8a0, { radius: 0, look: { wear: 'dungarees', style: 'ponytail', lashes: true, skin: 0xc68a5c, hair: 0xa8522a, pants: 0x5a6a8a } }),
  finch:  buildNPC(81, -6.1, 0, 'Excuse me! Do you know the sights? (E)', 0xf0efe6, { radius: 0, look: { wear: 'shirt', hat: 'straw', tache: true, skin: 0xf0c8a4, hair: 0xa8522a, pants: 0xb8a27a } }),
  vera:   buildNPC(38, -4.3, 0, 'Everybody is out walking and I have their post! (E)', 0x2a5ca8, { radius: 0, look: { wear: 'shirt', hat: 'cap', hatColor: 0x2a5ca8, style: 'ponytail', skin: 0x8a5a38, hair: 0x1a1210, pants: 0x2e3a56 } }),
  rook:   buildNPC(26, 55.5, 0, 'Just out for some air. (E)', 0x2f7a4a, { radius: 0, look: { wear: 'dress', style: 'long', skin: 0xf0c8a4, hair: 0x1a1210 } }),
};
smallTalk(TQ.odette, 'Odette', 'Seven years a critic, and I still order too much.', 'I never say where I am eating next. Bring a napkin.');
smallTalk(TQ.pip, 'Pip', 'Hot food, cold ears. That is the job.', 'I know every short cut in the valley, and most of them are hedges.');
smallTalk(TQ.bram, 'Bram', 'You notice a lamplighter only when he has not been.', 'Dusk is my favourite hour. It is also my busiest.');
smallTalk(TQ.zlata, 'Zlata', 'My mother stirred it left to right. I never asked why.', 'Eat something, you look like a fence post.');
smallTalk(TQ.mila, 'Mila', 'Rain is not the end of a picture. It is the end of an exhibition.', 'Every slab is a page, if you look at it kindly.');
smallTalk(TQ.finch, 'Mr Finch', 'I came for an afternoon. That was some time ago.', 'I have four hundred photographs of a well.');
smallTalk(TQ.vera, 'Vera', 'A letter box stays where you left it. People do not.', 'Rain, snow, geese. I deliver through all of it, except geese.');
smallTalk(TQ.rook, 'Rook', 'It is a nice night for a walk. Any time is.', 'Six kitchens on one square, and they had never once cooked together.');

// ==================== 3. the side quests ====================
const TASTES = [
  ['roma',   () => rdC.italian, 'Trattoria Roma: pizza, blistered from the wood oven. One plate, no bread, no apologies.'],
  ['sakura', () => rdC.sushi,   'Sakura Sushi: a perfect platter, cool as the river. Nothing on it has met a flame.'],
  ['dragon', () => rdC.chinese, 'Golden Dragon: noodles straight from the wok, hot enough to fog your eyes. Served with a spoon and good luck.'],
  ['delhi',  () => rdC.indian,  'Taste of Delhi: curry simmered since the morning. One bread for the sauce, a second for the rest of the sauce.'],
  ['ranch',  () => rdC.burger,  'Ranch House: a burger between two halves of a bun, and a basket straight out of the fryer.'],
  ['catch',  () => rdC.fish,    'The Catch: battered fish, a crackle you can hear from the door, and a slice of bread and butter.'],
];
const ORDERS = [
  { from: () => rdC.chinese, what: 'noodles', shop: 'the Golden Dragon', to: () => V[9],         whom: 'the lamp watcher on the north lane', secs: 13 },
  { from: () => rdC.burger,  what: 'burgers', shop: 'the Ranch House',   to: () => spN.groom,    whom: 'the groom at the stables',           secs: 23 },
  { from: () => rdC.indian,  what: 'curry',   shop: 'Taste of Delhi',    to: () => spN.tennis,   whom: 'the tennis coach, out past the park', secs: 28 },
];
const STEW = [
  ['spice',  () => rdC.indian,  'fire spice from Taste of Delhi', 'Curry cook: "Zlata sent you? Then take the good jar. The hot one."'],
  ['fish',   () => rdC.fish,    'river fish from The Catch',      'Fish fryer: "For stew? Thank heaven. I am tired of batter."'],
  ['tomato', () => rdC.italian, 'red tomatoes from Trattoria Roma', 'Pizza cook: "Three of the ripest. Do not tell the owner."'],
  ['noodle', () => rdC.chinese, 'ribbon noodles from the Golden Dragon', 'Wok cook: "Cut by hand this morning. In at the very end, or they sulk."'],
];
const WITNESSES = [
  ['roma',  () => rdC.italian, 'Pizza cook: "Our menu went as well! I saw a long dark plait of hair going round the corner. No, not a plait. Loose. Long and loose."'],
  ['wok',   () => rdC.chinese, 'Wok cook: "Green. Something green. I looked up, and the board was bare."'],
  ['catch', () => rdN.fish,    'Chippy owner: "She stands about on the lane, west of the square, as if she was waiting for a bus. No bus goes there."'],
];
const POST = {
  ferris: 'Ferris: straw hat, dungarees and a white beard. Walks round and round the inner ring.',
  odile:  'Odile: red dress, dark bun, always with a basket. Never far from Restaurant Row.',
  bartek: 'Bartek: yellow shirt, blue cap and a moustache. Meant to be training on the park avenue.',
  ines:   'Ines: purple dress and a long braid. Likes the quiet out on the west lane.',
  tobias: 'Tobias: bald, grey beard, blue shirt. Up and down the north road.',
};
const townQuests = [
  { id: 'tasting', giver: TQ.odette, title: "The Critic's Table",
    desc: 'Odette writes about food for the whole valley, and she has one golden rosette to give. Taste the best dish in all six restaurants, then pin the rosette outside the one her notes describe.',
    stages: [
      { text: 'Go inside each restaurant and taste what the cook is making.', n: 6, who: () => TASTES.filter(([k]) => !had('tasting', k)).map(t => t[1]()) },
      { text: 'Pin the rosette by the right door. Her notes say: "It came to me hot. It had been nowhere near an oven or a fryer. And it came with bread, twice."' },
    ],
    clues: () => TASTES.filter(([k]) => had('tasting', k)).map(t => t[2]),
    statusReady: 'Tell Odette where the rosette went.', readyToast: 'The golden rosette is up at Taste of Delhi!',
    bubbleActive: 'Six kitchens, one rosette. Take notes!', bubbleReady: 'Well? Who has it? (E)', bubbleDone: 'The second bread. That is what did it.',
    remind: 'Odette: "Go inside, and ask the cooks, not the owners. Your notes are in your quest log."' },

  { id: 'hotorders', giver: TQ.pip, title: 'Three Hot Orders',
    desc: 'Pip has a flat tyre and three suppers going cold. Pick each one up from the kitchen and get it there before the time runs out. If it goes cold, the kitchen will make it again.',
    stages: ORDERS.flatMap(o => [
      { text: `Pick up the ${o.what} from the cook inside ${o.shop}.`, who: () => [o.from()] },
      { text: `Run the ${o.what} to ${o.whom}. You have ${o.secs} seconds.`, who: () => [o.to()] },
    ]),
    statusReady: 'Tell Pip that all three got there hot.', readyToast: 'Three orders, all still steaming!',
    bubbleActive: 'Do not stop to chat, it is going cold!', bubbleReady: 'All three? Hot? (E)', bubbleDone: 'You are faster than my bike. Do not tell my bike.',
    remind: 'Pip: "Plan your way there before you pick it up. The clock starts at the counter."' },

  { id: 'nightshift', giver: TQ.bram, title: 'The Night Shift',
    desc: 'Five of the new street lamps have gone out, and Bram cannot get round them all. He needs oil from the blacksmith, and then somebody who does not mind the dark: the flame only takes at night. There are benches to rest on if it is still light.',
    stages: [
      { text: 'Fetch a can of lamp oil from the blacksmith at the market.', who: () => [V[15]] },
      { text: 'After dark, relight five lamps: the south and east sides of the inner ring, the west lane, the lane to Restaurant Row, and the park avenue.', n: 5 },
    ],
    statusReady: 'Tell Bram his lamps are burning.', readyToast: 'The last lamp catches. Not one dark corner left.',
    bubbleActive: 'You will know them. They are the dark ones.', bubbleReady: 'All five burning? (E)', bubbleDone: 'Look at that. The whole ring, end to end.',
    remind: 'Bram: "Wait for dark, or rest on a bench until it comes. Then look for the lamps that are not lit."' },

  { id: 'stew', giver: TQ.zlata, title: "Zlata's Lost Stew", hand: 'stew', handOn: 'ready',
    desc: 'Zlata can no longer walk as far as the Row, and nobody has cooked her mother\'s stew in twenty years. Four kitchens each have one part of it. Gather them, cook the stew in the big pot on the square in the right order, and carry it home to her.',
    stages: [
      { text: 'Ask the cooks inside for the four ingredients.', n: 4, who: () => STEW.filter(([k]) => !had('stew', k)).map(s => s[1]()) },
      { text: 'Cook at the pot on the square. Zlata says: "Fire wakes the pot. The sea goes in after it. Red hides the sea. Ribbons last, or they sulk."', n: 4 },
    ],
    clues: () => (questById('stew').stage ? [] : STEW.map(([k, , what]) => (had('stew', k) ? '✓ ' : '• ') + what)),
    statusReady: 'Carry the stew to Zlata on the west lane.', readyToast: 'It smells the way she said it would.',
    turninLabel: 'Press E to give Zlata her stew',
    bubbleActive: 'The order matters. It always mattered.', bubbleReady: 'Is that... let me smell it. (E)', bubbleDone: 'That is it. That is my mother\'s kitchen.',
    remind: 'Zlata: "Fire, sea, red, ribbons. Get it wrong and you start with a clean pot."' },

  { id: 'chalk', giver: TQ.mila, title: 'Pictures on the Pavement',
    desc: 'Mila wants a picture in every quarter of the village, but her chalks have rolled off in all directions. Find the four sticks, then draw where she asks. The pictures stay.',
    stages: [
      { text: "Find four sticks of chalk: by the maze gate, at the foot of the boulder hill, in the market square, and among the plaza fences.", n: 4 },
      { text: 'Draw four pictures: outside the Golden Dragon, by the plaza crossing on the north side, past the west bus shelter, and on the park avenue.', n: 4 },
    ],
    statusReady: 'Tell Mila the pictures are done.', readyToast: 'Four pictures. People are already walking round them.',
    bubbleActive: 'Big ones! Use the whole slab!', bubbleReady: 'Are they up? Are they big? (E)', bubbleDone: 'I saw a man step over the cat. He said sorry to it!',
    remind: 'Mila: "Chalk first, then the pictures. Somebody will tell you off. Keep drawing."' },

  { id: 'tour', giver: TQ.finch, title: 'The Grand Tour',
    desc: 'Mr Finch has one day and a great many photographs to take. Walk him round the sights and finish with supper on Restaurant Row. He stops for pictures, and if you get too far ahead he will stand and wait for you to come back.',
    stages: [
      { text: "Show him the founder's cairn, on the grass by the start of the avenue." },
      { text: 'Show him the gate of the hedge maze.' },
      { text: 'Show him the plaza well.' },
      { text: 'Bring him to the square on Restaurant Row for his supper.' },
    ],
    statusReady: 'Say goodbye to Mr Finch.', readyToast: 'Mr Finch has found a table, and a menu, and a second menu.',
    bubbleActive: 'Lead on! Not too fast!', bubbleReady: 'What a day! (E)', bubbleDone: 'I shall need a bigger album.',
    remind: 'Mr Finch: "I am right behind you. Mostly. Wait for me when I stop!"' },

  { id: 'menus', giver: rdC.sushi, title: 'Who Took the Menus?',
    desc: 'Every menu board on Restaurant Row has been going missing, one a night, and Sakura Sushi was last. Find out who has been seen, follow them without being noticed, and see where the menus go.',
    stages: [
      { text: 'Ask the pizza cook, the wok cook and the chippy owner what they saw.', n: 3, who: () => WITNESSES.filter(([k]) => !had('menus', k)).map(w => w[1]()) },
      { text: 'Find her on the lane west of the square, get behind her on the restaurant side, and follow her. Stay 6 to 18 metres behind, and stand still when she looks back.' },
      { text: 'She left something behind the west bus shelter. Search there.' },
    ],
    clues: () => WITNESSES.filter(([k]) => had('menus', k)).map(w => w[2]),
    statusReady: 'Take what you found back to the cook at Sakura Sushi.',
    readyToast: 'All six menus, copied onto one long page: "One Table for the Whole Row". It is a surprise for them.',
    bubbleActive: 'Quietly, please. Fish hear everything.', bubbleReady: 'You found my menu? (E)', bubbleDone: 'One table, six kitchens. She should have just asked!',
    remind: 'Sushi cook: "Ask the pizza cook, the wok cook, and the chippy owner out on the square."' },

  { id: 'walkpost', giver: TQ.vera, total: 1, title: 'Post on the Move', hand: 'letter', handOn: 'active',
    desc: 'Since the pavements opened, nobody is ever at home. Vera has five letters for five people who are all out walking somewhere. Track them down by what they look like, and put each letter in the right hand.',
    stages: [{ text: 'Find the five walkers and give them their letters.', n: 5 }],
    clues: () => Object.keys(POST).map(k => (had('walkpost', k) ? '✓ ' : '• ') + POST[k]),
    statusReady: 'Tell Vera her bag is empty.', readyToast: 'Five letters, five hands. The bag is empty!',
    bubbleActive: 'They never stand still, that is the trouble!', bubbleReady: 'All five? On foot? (E)', bubbleDone: 'Tomorrow I am bringing a whistle.',
    remind: 'Vera: "Their descriptions are in your quest log. They keep to their own streets, more or less."' },
];
// `seen` holds which of a set (kitchens, witnesses, letters) you have already done
for (const q of townQuests) {
  Object.assign(q, { state: 'none', progress: 0, stage: 0, seen: [], total: 1, statusActive: q.stages[0].text });
  if (!q.turnin) q.turnin = q.giver;
  quests.push(q);
}
function had(id, k) { return questById(id).seen.includes(k); }
function townHit(q, label) { stageHit(q, label); updateMarkers(); }
const doing = (id, stage) => { const q = questById(id); return q.state === 'active' && q.stage === stage ? q : null; };

// ---------- things to carry ----------
hands.stew = (() => {
  const g = new THREE.Group();
  addPart(g, new THREE.CylinderGeometry(0.15, 0.12, 0.15, 16), lambert(0x3a4a5a));
  addPart(g, new THREE.TorusGeometry(0.15, 0.014, 6, 18), lambert(0x5a6a7a), 0, 0.075, 0, Math.PI / 2);
  addPart(g, new THREE.CylinderGeometry(0.138, 0.138, 0.01, 16), lambert(0xb0502a), 0, 0.06, 0);
  for (let i = 0; i < 6; i++) addPart(g, new THREE.SphereGeometry(0.024, 7, 5), lambert([0xd94838, 0xf0e2b8, 0x4f8f3c][i % 3]), Math.cos(i * 1.9) * 0.08, 0.068, Math.sin(i * 1.9) * 0.08).scale.y = 0.5;
  for (const s of [-1, 1]) addPart(g, new THREE.TorusGeometry(0.035, 0.012, 6, 10), lambert(0x5a6a7a), s * 0.17, 0.03, 0, Math.PI / 2);
  return handItem(newLook(g, 'stew'), 0.05, -0.48, -0.72);
})();
hands.supper = (() => {                          // a paper bag, folded over at the top
  const g = new THREE.Group(), paper = lambert(0xc49a68);
  addPart(g, new THREE.BoxGeometry(0.22, 0.26, 0.14), paper);
  addPart(g, new THREE.BoxGeometry(0.225, 0.05, 0.08), lambert(0xa87f50), 0, 0.14, 0);
  addPart(g, new THREE.BoxGeometry(0.12, 0.1, 0.004), lambert(0xc23a34), 0, 0, 0.072);
  return handItem(newLook(g, 'supper'), 0.3, -0.4, -0.7, 0.06);
})();
hands.oilcan = (() => {
  const g = new THREE.Group(), tin = lambert(0x9a3a2a);
  addPart(g, new THREE.CylinderGeometry(0.09, 0.1, 0.16, 14), tin);
  addPart(g, new THREE.ConeGeometry(0.09, 0.07, 14), tin, 0, 0.115, 0);
  addPart(g, new THREE.CylinderGeometry(0.01, 0.022, 0.2, 8), mat.steel, 0.1, 0.12, 0, 0, 0, -0.8);
  addPart(g, new THREE.TorusGeometry(0.06, 0.01, 6, 12, Math.PI), mat.steel, -0.02, 0.14, 0);
  return handItem(newLook(g, 'lampoil'), 0.34, -0.4, -0.7);
})();
// what each step puts in your hands: follows the quests, so a refresh gets it right too
const townHeld = {};
function townHands() {
  const h = questById('hotorders'), l = questById('nightshift');
  for (const [k, id, on] of [['supper', 'hotorders', h.state === 'active' && h.stage % 2 === 1], ['oilcan', 'nightshift', l.state === 'active' && l.stage === 1]]) {
    if (!!townHeld[k] === on) continue;
    townHeld[k] = on;
    on ? carry(k, id) : putDown(k, id);
  }
  if (questById('walkpost').state === 'ready') putDown('letter', 'walkpost');   // all five delivered
}

// ---------- The Critic's Table: a rosette on one of six doors ----------
const rosette = () => {
  const g = new THREE.Group(), gold = lambert(0xe8b830), deep = lambert(0xc08a1c);
  for (let i = 0; i < 12; i++) addPart(g, new THREE.SphereGeometry(0.06, 7, 6), i % 2 ? gold : deep, Math.cos(i * TAU / 12) * 0.16, Math.sin(i * TAU / 12) * 0.16, 0).scale.z = 0.35;
  addPart(g, new THREE.CylinderGeometry(0.13, 0.13, 0.05, 18), lambert(0xfaf3dc), 0, 0, 0.01, Math.PI / 2);
  for (const s of [-1, 1]) addPart(g, new THREE.BoxGeometry(0.08, 0.36, 0.015), gold, s * 0.07, -0.3, -0.01, 0, 0, s * 0.22);
  newLook(g, 'critic');
  g.visible = false;
  scene.add(g);
  return g;
};
for (const [k, x, z, ry, no] of [
  ['roma', 36, 62, Math.PI, 'Pizza from a wood oven. Her notes say no oven.'],
  ['sakura', 60, 62, Math.PI, 'Cool as the river. Her notes say hot.'],
  ['dragon', 36, 50, Math.PI / 2, 'Hot, and no oven. But where was the bread?'],
  ['delhi', 60, 50, -Math.PI / 2, ''],
  ['ranch', 36, 38, 0, 'That basket came straight out of a fryer.'],
  ['catch', 60, 38, 0, 'Battered and fried. Her notes say no fryer.'],
]) {
  const T = houseTransform(x, z, ry), [px, pz] = T.toWorld(-1.6, 3.9), [rx, rz] = T.toWorld(-1.15, 3.07);
  const pin = rosette();
  pin.position.set(rx, 1.75, rz);
  pin.rotation.y = ry;
  const p = addPoint('tasting', px, pz, 1.7, 'Press E to pin the rosette here', 'Rosette pinned', null, q => {
    if (k !== 'delhi') { pin.visible = false; toast(`Not this one. ${no}`); return 'keep'; }
    townHit(q);
  });
  if (k === 'delhi') p.reveal = pin;
  p.stage = 1;
}

// ---------- Zlata's stew: the big pot on the square, and four baskets beside it ----------
{
  const pot = new THREE.Group(), ironM = lambert(0x3a3f46), at = [48, 45];
  addPart(pot, new THREE.CylinderGeometry(0.5, 0.4, 0.55, 18), ironM, 0, 0.72, 0);
  addPart(pot, new THREE.TorusGeometry(0.5, 0.045, 8, 22), ironM, 0, 1, 0, Math.PI / 2);
  addPart(pot, new THREE.CylinderGeometry(0.46, 0.46, 0.02, 18), lambert(0xa8502c), 0, 1.005, 0);      // just under the rim: the pot is solid
  for (let i = 0; i < 3; i++) addPart(pot, new THREE.CylinderGeometry(0.035, 0.045, 0.5, 6), ironM, Math.cos(i * TAU / 3) * 0.36, 0.3, Math.sin(i * TAU / 3) * 0.36);
  for (let i = 0; i < 4; i++) addPart(pot, new THREE.CylinderGeometry(0.05, 0.05, 0.5, 7), mat.woodD, 0, 0.2, 0, Math.PI / 2 - 0.15, 0, i * Math.PI / 4);
  addPart(pot, new THREE.CylinderGeometry(0.018, 0.018, 0.9, 6), mat.woodL, 0.2, 1.2, 0, 0, 0, -0.35);
  newLook(pot, 'stewpot', [], { far: 60 });
  pot.position.set(at[0], 0, at[1]);
  scene.add(pot);
  addObstacle(...at, 0.5, 0.5, 0, 1);
  const goods = { spice: 0xc8601c, fish: 0x7fa0b4, tomato: 0xd93a2c, noodle: 0xf0d890 }, names = { spice: 'the fire spice', fish: 'the river fish', tomato: 'the tomatoes', noodle: 'the ribbon noodles' };
  // laid out in no particular order
  for (const [k, x, z] of [['noodle', 46.3, 44.2], ['fish', 49.7, 44.2], ['tomato', 46.3, 46.3], ['spice', 49.7, 46.3]]) {
    const b = new THREE.Group();
    fbox(b, 0.5, 0.5, 0.5, mat.woodL, 0, 0.25, 0);
    addPart(b, new THREE.CylinderGeometry(0.2, 0.15, 0.14, 12), mat.wood, 0, 0.57, 0);
    for (let i = 0; i < 5; i++) {
      const o = addPart(b, new THREE.SphereGeometry(0.07, 8, 6), lambert(goods[k]), Math.cos(i * TAU / 5) * 0.09, 0.65, Math.sin(i * TAU / 5) * 0.09);
      if (k === 'fish') o.scale.set(1.8, 0.5, 0.7); else if (k === 'noodle') o.scale.set(1.3, 0.4, 1.3);
    }
    newLook(b, 'stewgoods', [['noodle', 'fish', 'tomato', 'spice'].indexOf(k)]);
    addObstacle(x, z, 0.27, 0.27, 0, 0.7);
    const p = addPoint('stew', x, z, 1.45, `Press E to add ${names[k]}`, '', b, q => {
      if (STEW[q.progress][0] === k) townHit(q, `You stir in ${names[k]}`);
      else { q.progress = 0; toast('The pot turns grey and sulks. Tip it out and start again: fire, sea, red, ribbons.'); renderQuests(); }
      return 'keep';
    }, STREET.lift(x, z));
    p.stage = 1;
  }
}

// ---------- the night shift: five lamps that are out ----------
const deadLamps = [];
for (const [x, z] of [[-4, -24.5], [24.5, 10], [-52, 3.5], [14, 57], [112, 5]]) {
  let best = -1, d = Infinity;
  STREET.lamps.forEach((l, i) => { const e = Math.hypot(l[0] - x, l[1] - z); if (e < d && !deadLamps.some(([k]) => k === i)) { d = e; best = i; } });
  const [lx, lz] = STREET.lamps[best];
  const p = addPoint('nightshift', lx, lz, 2, 'Press E to relight the lamp', '', null, q => {
    if (DAY.night < 0.5) { toast('The flame will not take in daylight. Come back after dark, or rest on a bench.'); return 'keep'; }
    townHit(q, 'Lamp lit');
    showLamps();
  });
  p.stage = 1;
  deadLamps.push([best, p]);
}
function showLamps() { STREET.setDead(questById('nightshift').state === 'done' ? [] : deadLamps.filter(([, p]) => !p.taken).map(([i]) => i)); }
showLamps();

// ---------- pictures on the pavement ----------
const chalks = [0xf4f0e6, 0xf0a0b8, 0x90c8e8, 0xf4d870];
[[45.8, -35.2], [HILL.foot[0] - 2.5, HILL.foot[1] + 1], [56.5, -1.5], [-10.4, 14.5]].forEach(([x, z], i) => {
  const g = new THREE.Group();
  // a good fat stick, and the same white by night, or nobody would ever find it
  addPart(g, new THREE.CylinderGeometry(0.1, 0.11, 0.7, 12), new THREE.MeshBasicMaterial({ color: chalks[i] }), 0, 0.12, 0, Math.PI / 2, 0, 0.6);
  addPart(g, new THREE.CylinderGeometry(0.116, 0.116, 0.26, 12), lambert(0x4a6a9c), 0.06, 0.12, 0.08, Math.PI / 2, 0, 0.6);
  newLook(g, 'chalk', [chalks[i]]);
  addPoint('chalk', x, z, 1.9, 'Press E to pick up the chalk', 'Chalk found', g, undefined, STREET.lift(x, z)).stage = 0;
});
function chalkPicture(x, z, turn, draw) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 512;
  const c = cv.getContext('2d');
  c.lineCap = c.lineJoin = 'round';
  // a chalk line is several shaky ones
  const pen = (col, w, path) => {
    c.strokeStyle = col;
    for (let i = 0; i < 5; i++) {
      c.globalAlpha = 0.42;
      c.lineWidth = w * (0.5 + (i % 3) * 0.2);
      c.save(); c.translate(Math.sin(i * 7) * 3, Math.cos(i * 5) * 3); c.beginPath(); path(c); c.stroke(); c.restore();
    }
  };
  const fill = (col, path) => { c.save(); c.beginPath(); path(c); c.clip(); c.strokeStyle = col; c.globalAlpha = 0.5; c.lineWidth = 7; for (let i = -512; i < 512; i += 11) { c.beginPath(); c.moveTo(i, 512); c.lineTo(i + 512, 0); c.stroke(); } c.restore(); };
  draw(pen, fill);
  // rubbed by the grain of the stone
  c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out';
  let s = 31; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  c.fillStyle = 'rgba(0,0,0,.55)';
  for (let i = 0; i < 9000; i++) c.fillRect(r() * 512, r() * 512, 1.5 + r() * 2.5, 1.5 + r() * 2);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 2.1), new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }));
  m.rotation.set(-Math.PI / 2, 0, turn);
  m.position.set(x, STREET.lift(x, z) + 0.012, z);
  m.receiveShadow = true;
  m.visible = false;
  scene.add(m);
  const p = addPoint('chalk', x, z, 1.9, 'Press E to draw on the pavement', 'Picture drawn', null);
  p.stage = 1;
  p.reveal = m;
}
const WHITE = '#fbf8ee', PINK = '#f28fb0', BLUE = '#6fb8e6', YELLOW = '#f6d358', GREEN = '#86cf7a', RED = '#ea6a52';
chalkPicture(43.4, 50, Math.PI / 2, (pen, fill) => {           // a dragon curled round a bowl of noodles
  const body = c => { c.moveTo(70, 330); c.bezierCurveTo(60, 120, 250, 40, 330, 130); c.bezierCurveTo(400, 210, 300, 270, 260, 220); };
  fill(YELLOW, c => c.ellipse(256, 390, 130, 70, 0, 0, Math.PI));
  pen(RED, 34, body); pen(YELLOW, 8, body);
  pen(WHITE, 9, c => { c.moveTo(120, 385); c.lineTo(392, 385); c.moveTo(126, 390); c.quadraticCurveTo(256, 520, 386, 390); });
  for (let i = 0; i < 5; i++) pen(YELLOW, 7, c => { c.moveTo(170 + i * 40, 380); c.quadraticCurveTo(150 + i * 45, 330, 190 + i * 36, 310); });
  pen(WHITE, 7, c => { c.arc(338, 128, 9, 0, 7); c.moveTo(370, 100); c.lineTo(412, 60); c.moveTo(350, 88); c.lineTo(372, 40); });
});
chalkPicture(-6.4, 23.8, Math.PI, (pen, fill) => {              // a sun over the well
  fill(YELLOW, c => c.arc(256, 180, 82, 0, 7));
  pen(YELLOW, 10, c => { c.arc(256, 180, 84, 0, 7); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.moveTo(256 + Math.cos(a) * 106, 180 + Math.sin(a) * 106); c.lineTo(256 + Math.cos(a) * 146, 180 + Math.sin(a) * 146); } });
  pen(RED, 8, c => { c.arc(256, 190, 40, 0.3, 2.84); c.moveTo(232, 160); c.lineTo(232, 168); c.moveTo(280, 160); c.lineTo(280, 168); });
  pen(BLUE, 10, c => { for (let y = 380; y < 480; y += 36) { c.moveTo(60, y); for (let x = 60; x < 440; x += 64) c.quadraticCurveTo(x + 32, y - 34, x + 64, y); } });
});
chalkPicture(-67.8, 11.4, -Math.PI / 2, (pen, fill) => {        // a very large cat
  const head = c => { c.moveTo(130, 210); c.lineTo(140, 80); c.lineTo(214, 146); c.quadraticCurveTo(256, 136, 298, 146); c.lineTo(372, 80); c.lineTo(382, 210); c.quadraticCurveTo(390, 340, 256, 350); c.quadraticCurveTo(122, 340, 130, 210); };
  fill('#f0a04c', head);
  pen(WHITE, 10, head);
  pen(GREEN, 14, c => { c.moveTo(196, 214); c.arc(196, 222, 15, 0, 7); c.moveTo(326, 222); c.arc(316, 222, 15, 0, 7); });
  pen(PINK, 10, c => { c.moveTo(244, 262); c.lineTo(268, 262); c.lineTo(256, 276); c.closePath(); });
  pen(WHITE, 6, c => { c.moveTo(256, 278); c.quadraticCurveTo(236, 304, 218, 288); c.moveTo(256, 278); c.quadraticCurveTo(276, 304, 294, 288); for (const s of [-1, 1]) for (const d of [-14, 6, 26]) { c.moveTo(256 + s * 60, 268 + d * 0.4); c.lineTo(256 + s * 180, 262 + d * 1.6); } });
  pen('#f0a04c', 26, c => { c.moveTo(330, 350); c.bezierCurveTo(470, 380, 470, 480, 350, 470); });
});
chalkPicture(107.4, 5.7, 0, (pen, fill) => {                    // a horse going over a rainbow
  [RED, YELLOW, GREEN, BLUE, PINK].forEach((col, i) => pen(col, 14, c => c.arc(256, 460, 220 - i * 24, Math.PI, 0)));
  const horse = c => { c.moveTo(130, 200); c.lineTo(290, 190); c.lineTo(340, 100); c.lineTo(400, 130); c.lineTo(392, 158); c.lineTo(350, 158); c.lineTo(322, 240); c.lineTo(380, 290); c.moveTo(310, 244); c.lineTo(350, 316); c.moveTo(322, 240); c.lineTo(160, 250); c.lineTo(96, 306); c.moveTo(150, 246); c.lineTo(70, 270); c.moveTo(160, 250); c.lineTo(130, 200); c.quadraticCurveTo(84, 176, 60, 220); };
  pen(WHITE, 13, horse);
  pen(PINK, 9, c => { for (let i = 0; i < 5; i++) { c.moveTo(338 - i * 11, 106 + i * 18); c.lineTo(308 - i * 11, 100 + i * 19); } });
});

// ---------- the grand tour ----------
[[96, 12.5, "the founder's cairn"], [49, -36.2, 'the hedge maze'], [0, 2.6, 'the plaza well'], [48, 53.4, 'Restaurant Row']].forEach(([x, z, what], i) => {
  const p = addPoint('tour', x, z, 3.4, `Press E to show Mr Finch ${what}`, '', null, q => {
    const f = TQ.finch.group.position;
    if (Math.hypot(f.x - pos.x, f.z - pos.z) > 8) { toast('Mr Finch is not here yet. Go back and fetch him.'); return 'keep'; }
    townHit(q);
    tour.photo = 3;
    if (q.state === 'ready') settleFinch();
  });
  p.stage = i;
});
const tour = { trail: [], photo: 0, next: 14, waiting: false };
const FINCH_TABLE = [50.6, 53.6];
// He keeps out of the stone ring round the tree in the restaurant square (world.js)
function finchOffTree(g) {
  const dx = g.x - 48, dz = g.z - 50, l = Math.hypot(dx, dz);
  if (l >= 2.1) return;
  if (l < 0.01) { g.z += 2.1; return; }
  g.x = 48 + dx / l * 2.1;
  g.z = 50 + dz / l * 2.1;
}
function settleFinch() {
  const n = TQ.finch;
  finchOffTree(n.group.position);
  n.walk = null;
  n.near = 5;
  n.home = { x: n.group.position.x, z: n.group.position.z };
}
function followStep(n, dt) {
  const g = n.group.position, d = Math.hypot(pos.x - g.x, pos.z - g.z), w = n.walk, T = tour.trail;
  if (tour.photo > 0) { tour.photo -= dt; w.yaw = null; return false; }
  if (tour.waiting) {
    if (d < 7) { tour.waiting = false; T.length = 0; tour.next = 10; } else { w.yaw = Math.atan2(pos.x - g.x, pos.z - g.z); return false; }
  } else if (d > 28) { tour.waiting = true; toast('Mr Finch has lost sight of you. He is waiting where he is.'); return false; }
  tour.next -= dt;
  if (tour.next <= 0 && d > 3) { tour.next = 15 + Math.random() * 9; tour.photo = 3.5; toast('Mr Finch: "One moment! Just one more photograph."'); return false; }
  // he walks where you walked, so he never has to find his own way round a house
  while (T.length && Math.hypot(T[0][0] - g.x, T[0][1] - g.z) < 0.5) T.shift();
  const [tx, tz] = T[0] || [pos.x, pos.z], dx = tx - g.x, dz = tz - g.z, l = Math.hypot(dx, dz);
  if (l < 0.1 || d < 2.3) return false;
  const step = Math.min(l, (d > 9 ? 7 : d > 5 ? 5 : 2.6) * dt);
  g.x += dx / l * step;
  g.z += dz / l * step;
  const sx = g.x, sz = g.z;
  finchOffTree(g);
  // a step into the ring slides him round it, so he comes out on the far side
  if (g.x !== sx || g.z !== sz) {
    const a = Math.atan2(g.z - 50, g.x - 48), side = (g.x - 48) * (tz - g.z) - (g.z - 50) * (tx - g.x) < 0 ? -1 : 1, b = a + side * step / 2.1;
    g.x = 48 + Math.cos(b) * 2.1;
    g.z = 50 + Math.sin(b) * 2.1;
    if (Math.hypot(tx - 48, tz - 50) < 2.1) T.shift();
  }
  w.yaw = Math.atan2(dx, dz);
  return true;
}
function startTour() {
  TQ.finch.walk = { step: followStep, yaw: null, busy: false };
  TQ.finch.near = 2.2;
  tour.trail.length = 0; tour.waiting = false; tour.photo = 0;
}
function runTour() {
  const n = TQ.finch, q = questById('tour');
  if (q.state !== 'active') return;
  if (!n.walk) startTour();
  const T = tour.trail, last = T[T.length - 1];
  if (last && Math.hypot(last[0] - pos.x, last[1] - pos.z) > 7) {   // off by bus or car: he cannot follow that
    T.length = 0;
    if (Math.hypot(n.group.position.x - pos.x, n.group.position.z - pos.z) > 12 && !tour.waiting) { tour.waiting = true; toast('Mr Finch could not keep up. He is waiting where you left him.'); }
    return;
  }
  if (!tour.waiting && !riding && !driving && !ferry && !rowing && !swimming && (!last || Math.hypot(last[0] - pos.x, last[1] - pos.z) > 0.7)) T.push([pos.x, pos.z]);
}

// ---------- who took the menus ----------
{
  const g = new THREE.Group();
  fbox(g, 0.7, 0.4, 0.5, mat.woodL, 0, 0.2, 0);
  for (let i = 0; i < 6; i++) fbox(g, 0.34, 0.012, 0.46, lambert([0xf6eedc, 0xc23a34, 0x2a5ca8, 0xe0a63a, 0x2f7a4a, 0xf6eedc][i]), (i % 2 - 0.5) * 0.12, 0.41 + i * 0.013, 0, i * 0.35);
  newLook(g, 'menus');
  const p = addPoint('menus', -63.6, 8.4, 2, 'Press E to search the crate', 'Menus found', g, q => { townHit(q); }, STREET.lift(-63.6, 8.4));
  p.stage = 2;
}
const trail = { mode: 'home', path: [], i: 0, look: 0, next: 9, lost: 0, still: null };
const ROOK_AT = [26, 55.5];
function rookHome() {
  const n = TQ.rook;
  Object.assign(trail, { mode: 'home', i: 0, next: 9, lost: 0, look: 0 });
  n.walk = { step: rookStep, yaw: null, busy: false };
  n.near = 3;
  n.group.position.x = ROOK_AT[0];
  n.group.position.z = ROOK_AT[1];
}
function rookStep(n, dt) {
  const w = n.walk, g = n.group.position;
  if (trail.mode === 'look') { w.yaw = Math.atan2(pos.x - g.x, pos.z - g.z); return false; }
  if (trail.mode !== 'go') { w.yaw = Math.PI / 2; return false; }
  const t = PATHS.nodes[trail.path[trail.i]];
  if (!t) return false;
  const dx = t.x - g.x, dz = t.z - g.z, d = Math.hypot(dx, dz), step = Math.min(d, 2.7 * dt);
  if (d < 0.1) { trail.i++; return true; }
  g.x += dx / d * step;
  g.z += dz / d * step;
  w.yaw = Math.atan2(dx, dz);
  return true;
}
function runTrail(dt) {
  const q = doing('menus', 1), n = TQ.rook, g = n.group.position;
  if (!q) { if (trail.mode === 'go' || trail.mode === 'look') rookHome(); return null; }
  n.near = 0;                                    // she is not stopping to talk
  const d = Math.hypot(pos.x - g.x, pos.z - g.z);
  const caught = why => { rookHome(); toast(why + ' She has doubled back to the lane. Try again.'); return null; };
  if (trail.mode === 'home') {
    if (!trail.path.length) trail.path = PATHS.route(PATHS.nearest(...ROOK_AT), PATHS.nearest(-65.4, 4.3));
    // she sets off west, so wait until nobody is standing in her way
    if (pos.x < g.x + 1) return d < 40 ? 'She would walk right into you here. Wait on the restaurant side of her.' : null;
    if (d < 17 && d > 6) { trail.mode = 'go'; toast('There she goes. Keep your distance.'); }
    return d < 40 ? (d <= 6 ? 'Too close. Back off a little, then follow.' : 'She is on the lane, in green.') : null;
  }
  if (d < 5) return caught('She saw you!');
  trail.lost = d > 24 ? trail.lost + dt : 0;
  if (trail.lost > 4) return caught('You lost her.');
  if (trail.mode === 'look') {
    trail.look -= dt;
    // a second to stop in, then no moving unless you are well back
    if (trail.look < 1.9) {
      if (!trail.still) trail.still = [pos.x, pos.z];
      else if (d < 13 && Math.hypot(pos.x - trail.still[0], pos.z - trail.still[1]) > 0.35) return caught('She saw you move!');
    }
    if (trail.look <= 0) { trail.mode = 'go'; trail.next = 7 + Math.random() * 5; }
    return 'She is looking back. Stand still!';
  }
  trail.next -= dt;
  if (trail.next <= 0) { trail.mode = 'look'; trail.look = 3; trail.still = null; }
  if (trail.i >= trail.path.length) {
    trail.mode = 'done';
    townHit(q);
    freeRook();
    return null;
  }
  return `${Math.round(d)} m behind her${d > 18 ? ' — too far, catch up!' : d < 7 ? ' — too close!' : ''}`;
}
// Her errand done, she is one more person out for a walk
function freeRook() {
  const n = TQ.rook, at = PATHS.nearest(n.group.position.x, n.group.position.z);
  trail.mode = 'done';
  n.near = 2.7;
  n.walk = { step: stroll, area: [0, 0, 90], speed: 1.35, yaw: null, busy: false, at, from: -1, pause: 0, x: PATHS.nodes[at].x, z: PATHS.nodes[at].z, kind: 0 };
}

// ---------- three hot orders: the clock ----------
let supperT = 0;
function runOrders(dt) {
  const q = questById('hotorders');
  if (q.state !== 'active' || q.stage % 2 === 0) return null;
  if (!mg && !COMP.on) supperT -= dt;
  const o = ORDERS[q.stage >> 1];
  if (supperT <= 0) {
    q.stage--;
    q.progress = 0;
    toast(`Stone cold! They are making the ${o.what} again at ${o.shop}.`);
    updateMarkers(); renderQuests(); spSave();
    return null;
  }
  return `${o.what[0].toUpperCase() + o.what.slice(1)} for ${o.whom}: ${Math.ceil(supperT)}s`;
}

// ---------- what E does ----------
function townInteract(cand, grounded) {
  if (!grounded || mg) return;
  const ask = (n, label, fn, r = 3) => { if (!n.raceHidden) cand(n.group.position.x, n.group.position.z, r, label, fn, 2); };   // as far off as small talk, so it never comes instead
  // each its own name: what E does runs later, when a shared one would have moved on
  const tq = doing('tasting', 0);
  if (tq)
    for (const [k, who, note] of TASTES) if (!had('tasting', k))
      ask(who(), 'Press E to taste the dish', () => { tq.seen.push(k); toast(note); townHit(tq); });
  const sq = doing('stew', 0);
  if (sq)
    for (const [k, who, , line] of STEW) if (!had('stew', k))
      ask(who(), 'Press E to ask for the ingredient', () => { sq.seen.push(k); toast(line); townHit(sq); });
  const mq = doing('menus', 0);
  if (mq)
    for (const [k, who, line] of WITNESSES) if (!had('menus', k))
      ask(who(), 'Press E to ask about the menus', () => { mq.seen.push(k); toast(line); townHit(mq); });
  const nq = doing('nightshift', 0);
  if (nq)
    ask(V[15], 'Press E to ask for lamp oil', () => { townHit(nq); });
  const wq = doing('walkpost', 0);
  if (wq)
    for (const k in postFor) if (!had('walkpost', k))
      ask(postFor[k], 'Press E to hand over a letter', () => { wq.seen.push(k); townHit(wq, `Letter delivered to ${postFor[k].chat[0].split(':')[0]}`); });
  const q = questById('hotorders');
  if (q.state === 'active') {
    const o = ORDERS[q.stage >> 1];
    if (q.stage % 2 === 0) ask(o.from(), `Press E to pick up the ${o.what}`, () => { supperT = o.secs; townHit(q); });
    else ask(o.to(), `Press E to hand over the ${o.what}`, () => { townHit(q); }, 3.2);
  }
}
// a bench, for waiting until dark or until morning
function benchInteract(cand) {
  if (!mg && !DAY.resting && !doing('menus', 1))
    for (const [x, z] of STREET.benches)
      cand(x, z, 1.7, DAY.h >= 5.5 && DAY.h < 20.5 ? 'Press E to rest until dark' : 'Press E to rest until morning', restOnBench);
}
// The host keeps the clock, so a guest asks them to move it on
function restOnBench() {
  if (net.mode === 'client') { netSend({ t: 'rest' }); toast('You sit down, and the hours go by.'); return; }
  DAY.rest(() => { toast(DAY.night > 0.5 ? 'Night has fallen.' : 'Good morning!'); spSave(); });
}

// ---------- the line at the top of the screen, and the map ----------
const townHud = document.createElement('div');
townHud.id = 'townHud';
document.body.appendChild(townHud);
let hudText = '';
function townMapDots(toX, toY) {                  // whoever you are in the middle of an errand with
  const dot = (x, z) => { mmCtx.fillStyle = '#ff9440'; mmCtx.beginPath(); mmCtx.arc(toX(x), toY(z), 3, 0, 7); mmCtx.fill(); };
  const h = questById('hotorders');
  if (h.state === 'active' && h.stage % 2) { const p = ORDERS[h.stage >> 1].to().group.position; dot(p.x, p.z); }
  if (questById('tour').state === 'active') dot(TQ.finch.group.position.x, TQ.finch.group.position.z);
}

// ---------- every frame ----------
// Everybody is drawn a second time for their shadow, which past 45 m is a speck:
// leaving those out more than pays for the extra people
let shadeAt = 0;
function shadeTick() {
  for (let i = 0; i < 12; i++) {                  // a few people each frame
    const n = npcs[shadeAt = (shadeAt + 1) % npcs.length], g = n.group.position;
    const far = Math.hypot(g.x - pos.x, g.z - pos.z) > 45;
    if (far === !!n.unshaded) continue;
    n.unshaded = far;
    if (far) { n.shaded = []; n.group.traverse(o => { if (o.castShadow) { n.shaded.push(o); o.castShadow = false; } }); }
    else for (const o of n.shaded) o.castShadow = true;
  }
}
let townReady = false;
function townStart() {                            // once everything that stands about has been built, but before a save is put back
  if (townReady) return;
  townReady = true;
  PATHS.build();
  for (const n of TOWN.walkers) {
    const w = n.walk, at = PATHS.nearest(...w.start), p = PATHS.nodes[at];
    Object.assign(w, { at, x: p.x, z: p.z, kind: 0 });
    n.group.position.set(p.x, STREET.lift(p.x, p.z), p.z);
    n.home = { x: p.x, z: p.z };
    w.area = [p.x, p.z, w.area[2]];
  }
  for (const n of npcs) if (n.radius > 0) n.plan = planPotter(n);
}
function updateTown(dt) {
  townStart();
  townHands();
  runTour();
  let text = runOrders(dt) || (mg || COMP.on ? null : runTrail(dt));
  if (!text && questById('tour').state === 'active' && !mg && !COMP.on) {
    const f = TQ.finch.group.position, d = Math.round(Math.hypot(f.x - pos.x, f.z - pos.z));
    text = `Mr Finch: ${tour.waiting ? `waiting for you, ${d} m away` : tour.photo > 0 ? 'taking a photograph' : `${d} m behind`}`;
  }
  if (DAY.resting) text = `Resting… ${DAY.label()}`;
  if ((text || '') !== hudText) { hudText = text || ''; townHud.textContent = hudText; townHud.style.display = hudText ? 'block' : 'none'; }
  // past 90 m a person is a few pixels tall, so even on Best they can wait
  if (gfx().people === Infinity) for (const n of npcs) gfxFar(n.group, 90);
  shadeTick();
}
// Where Mr Finch is, while you are showing him round (saved in quests.js)
function finchSpot() {
  const p = TQ.finch.group.position;
  return questById('tour').state === 'active' ? [p.x, p.z] : undefined;
}
// After a refresh: put back what is not simply read off the quest states
function townRestore(finch) {
  townStart();
  showLamps();
  const h = questById('hotorders'), t = questById('tour'), m = questById('menus');
  if (h.state === 'active' && h.stage % 2) h.stage--;       // that supper is cold by now
  const f = TQ.finch.group.position;
  if (t.state === 'active') {
    [f.x, f.z] = Array.isArray(finch) && finch.every(Number.isFinite) ? finch : [pos.x + 1.5, pos.z + 1.5];
    startTour();
    tour.waiting = Math.hypot(f.x - pos.x, f.z - pos.z) > 7;
  }
  else if (t.state !== 'none') { [f.x, f.z] = FINCH_TABLE; settleFinch(); }
  if (m.state === 'done' || m.state === 'ready' || m.stage > 1) freeRook();
}
rookHome();
updateMarkers();
