// sessions.js — Several sports and minigames at once in one lobby
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

// Every shared activity is a session with players of its own. The lobby host
// hands out invitations and places and passes messages along, whether or not
// they are playing; one of the players (the lead) referees the game itself.
//   invite → rules on screen → Ready takes a place, Quit turns it down → play
const SES = { wait: null };        // the invitation I am looking at, or signed up for
const sessions = new Map();        // host only: sid → session
let sesNo = 0;
const SES_WAIT = 45;               // seconds the slow readers get once somebody is ready

// ---- where each activity happens, and how many can take part ----
// `open` venues have room for separate groups side by side; the rest are first
// come, first served.
const COMP_PLACES = {
  sprint:   { key: 'track', where: 'The track', max: 6 },
  lap400:   { key: 'track', where: 'The track', max: 6 },
  hurdles:  { key: 'track', where: 'The track', max: 6 },
  longjump: { key: 'longjump', open: true, max: 8 },
  javelin:  { key: 'javelin', open: true, max: 8 },
  swim:     { key: 'pool', where: 'The pool', max: 5 },
  regatta:  { key: 'lake', where: 'The lake', max: 5 },
  derby:    { key: 'racecourse', where: 'The racecourse', max: Math.min(8, horses.length) },
  archery:  { key: 'archery', open: true, max: 6 },
  golf:     { key: 'golf', open: true, max: 8 },
  football: { key: 'pitch', where: 'The football pitch', max: 10 },
  tennis:   { key: 'court', where: 'The tennis court', max: 2 },
};
const MG_PLACES = [
  { key: 'maze', where: 'The maze' }, { key: 'ring', where: 'The inner ring' },
  { key: 'plaza', where: 'The plaza' }, { key: 'plaza', where: 'The plaza' },
  { key: 'course', where: 'The hurdle course' }, { key: 'hill', where: 'The hill' },
  { key: 'road', where: 'The ring road' },
];
function placeOf(kind, id) { return kind === 'mg' ? { max: MG_OFFS.length, ...MG_PLACES[id] } : COMP_PLACES[id]; }
function activityName(kind, id) { return kind === 'mg' ? minigames[id].title : eventById(id).name; }
// what I am doing, as sent out with my position
function myActivity() {
  if (COMP.on) return placeOf('comp', COMP.on.ev.id).key + (COMP.on.court || '');
  return mg ? placeOf('mg', mg.g).key : 0;
}
// who has a venue at the moment, if anyone
function venueHolder(key) {
  for (const s of sessions.values()) if (s.key === key) return nameOf(s.party ? s.party[0] : s.by);
  for (const rp of remotePlayers.values()) if (rp.tgt && rp.tgt.b === key) return rp.name;
  return net.mode === 'host' && myActivity() === key ? myAp.name : null;
}
// Find room for an activity: { court } where there is some, { busy } if not
function findRoom(kind, id) {
  const p = placeOf(kind, id);
  if (p.open) return { key: p.key };
  if (id === 'tennis') {
    const court = ['', 1].find(n => !venueHolder(p.key + n));
    if (court !== undefined) return { key: p.key + court, court };
    return { busy: 'Both tennis courts are taken — first come, first served. Try again in a bit.' };
  }
  const who = venueHolder(p.key);
  return who ? { busy: `${p.where} is in use by ${who} — try something else, or wait for them to finish.` } : { key: p.key };
}
function playerBusy(pid, asking) {
  for (const s of sessions.values()) if (s.party ? s.party.includes(pid) : s.invited.has(pid)) return true;
  if (pid === 'host') return !!(COMP.on || mg);
  const rp = remotePlayers.get(pid);
  if (asking) return !rp;            // they checked for themselves before asking
  return !rp || !!(rp.tgt && rp.tgt.b);
}
function tellPlayer(pid, msg) { sesTo(pid, { t: 'toast', msg }); }

// ==================== the host's side ====================
function sesTo(pid, m) {
  if (pid === 'host') { if (m.t === 'toast') toast(m.msg); else sesOnMsg(m); return; }
  const conn = net.conns.find(c => c.peer === pid);
  if (conn && conn.open) conn.send(m);
}
function sesAll(s, m) { for (const pid of s.party ? s.party.slice() : [...s.invited]) sesTo(pid, { ...m, sid: s.sid }); }

// Football: who is on which side. Everyone may pick one on the invitation, five
// at most to a side, and sees what the others have picked.
const hasTeams = s => s.kind === 'comp' && eventById(s.id).kind === 'goals';
const onSide = (s, k) => [...s.invited].filter(p => s.teams[p] === k).length;
function teamList(s) {
  if (!hasTeams(s)) return undefined;
  return [...s.invited].map(id => ({ id, name: nameOf(id), team: s.teams[id] === undefined ? null : s.teams[id], ready: s.ready.includes(id) }));
}
// Whoever did not pick goes to the smaller side. With no AI to make up the other
// team, the last to be ready changes sides rather than have nobody to play.
function settleTeams(s) {
  const n = [0, 0], teams = {};
  for (const p of s.party) if (s.teams[p] !== undefined) n[teams[p] = s.teams[p]]++;
  for (const p of s.party) if (teams[p] === undefined) n[teams[p] = n[1] < n[0] ? 1 : 0]++;
  if (!s.opts.useAI && s.party.length > 1 && !(n[0] && n[1])) teams[s.party[s.party.length - 1]] = n[0] ? 1 : 0;
  return teams;
}
function hostOpen(pid, d, again) {
  const { kind, id } = d;
  if (kind === 'mg' ? !minigames[id] : !eventById(id)) return;
  if (!again && playerBusy(pid, true)) { tellPlayer(pid, 'Finish what you are doing first.'); return; }
  const room = again ? { key: again.key, court: again.court } : findRoom(kind, id);
  if (room.busy) { tellPlayer(pid, room.busy); return; }
  // everyone with nothing on is asked along; the rest are left to it
  const others = again ? again.party.filter(p => p !== pid) : ['host', ...remotePlayers.keys()].filter(p => p !== pid && !playerBusy(p));
  const s = { sid: ++sesNo, kind, id, opts: d.opts || {}, by: pid, key: room.key, court: room.court,
              max: placeOf(kind, id).max, invited: new Set([pid, ...others]), ready: [], party: null, deadline: 0,
              teams: { ...(again && again.teams) } };      // the same sides again, until they pick otherwise
  if (kind === 'mg' && s.invited.size < 2) {
    if (again) { sesTo(pid, { t: 'sesEnd', sid: again.sid, msg: 'Nobody left to race against.' }); return; }
    tellPlayer(pid, 'Everyone else is busy — minigames need at least 2 players.');
    return;
  }
  sessions.set(s.sid, s);
  sesAll(s, { t: 'sesGo', kind, id, opts: s.opts, by: nameOf(pid), max: s.max, tot: Math.min(s.max, s.invited.size),
              old: d.old, who: teamList(s) });
}
function hostRelease(s, pid, msg) {
  s.invited.delete(pid);
  s.ready = s.ready.filter(p => p !== pid);
  sesTo(pid, { t: 'sesEnd', sid: s.sid, msg });
}
// Hand out the places in the order people pressed Ready. Whoever asked for the
// game has the first one kept for them.
function hostCheck(s) {
  if (s.party || !sessions.has(s.sid)) return;
  const name = activityName(s.kind, s.id), min = s.kind === 'mg' ? 2 : 1;
  if (!s.invited.size) { sessions.delete(s.sid); return; }
  if (s.invited.size < min) {
    sessions.delete(s.sid);
    sesAll(s, { t: 'sesEnd', msg: `${name} cancelled — nobody else joined.` });
    return;
  }
  const kept = s.invited.has(s.by) && !s.ready.includes(s.by) ? 1 : 0;
  if (s.ready.length >= s.max - kept) {
    const inn = s.ready.slice(0, s.max - kept);
    for (const pid of [...s.invited])
      if (!inn.includes(pid) && !(kept && pid === s.by))
        hostRelease(s, pid, `${name} is full — first come, first served.` + (s.kind === 'comp' ? ' You can watch from the side.' : ''));
  }
  const late = s.deadline && Date.now() > s.deadline;
  if (late && s.ready.length < min) {
    sessions.delete(s.sid);
    sesAll(s, { t: 'sesEnd', msg: `${name} cancelled — nobody else joined.` });
    return;
  }
  if (s.ready.length === s.invited.size || late) { hostStart(s); return; }
  sesAll(s, { t: 'sesN', n: s.ready.length, tot: Math.min(s.max, s.invited.size),
              left: s.deadline ? Math.ceil((s.deadline - Date.now()) / 1000) : 0, who: teamList(s) });
}
function hostStart(s) {
  for (const pid of [...s.invited])
    if (!s.ready.includes(pid)) hostRelease(s, pid, `${activityName(s.kind, s.id)} started without you.` + (s.kind === 'comp' ? ' You can watch from the side.' : ''));
  s.party = s.ready.slice();
  s.lead = s.party.includes('host') ? 'host' : s.party[0];
  if (hasTeams(s)) s.teams = settleTeams(s);
  // a derby only uses horses nobody else is out riding
  const ridden = h => h.rider && !s.party.includes(h.rider);
  sesAll(s, { t: 'sesStart', order: s.party, lead: s.lead, seed: (Math.random() * 1e9) | 0, wait: 4000,
              court: s.court, teams: hasTeams(s) ? s.teams : undefined, horses: horses.map((h, i) => i).filter(i => !ridden(horses[i])) });
}
// Somebody turned it down, walked out or lost their connection
function hostLeave(s, pid) {
  if (!s.party) {
    s.invited.delete(pid);
    s.ready = s.ready.filter(p => p !== pid);
    hostCheck(s);
    return;
  }
  if (!s.party.includes(pid)) return;
  s.party = s.party.filter(p => p !== pid);
  if (!s.party.length) { sessions.delete(s.sid); return; }
  if (s.lead === pid) s.lead = s.party.includes('host') ? 'host' : s.party[0];
  if (s.paused) { s.paused = false; sesAll(s, { t: 'sesPaused', on: false }); }
  sesAll(s, { t: 'sesGone', id: pid, name: nameOf(pid), lead: s.lead });
}
function hostSesDrop(pid) { for (const s of [...sessions.values()]) hostLeave(s, pid); }
function hostSesMsg(pid, d) {
  if (d.t === 'sesReq') { hostOpen(pid, d); return; }
  if (d.t === 'sesPing') { sesTo(pid, { t: 'sesPong', n: d.n }); return; }     // (see sureOfHost)
  const s = sessions.get(d.sid);
  if (!s) { if (d.t === 'sesRdy') sesTo(pid, { t: 'sesEnd', sid: d.sid, msg: 'Too late — that one is over.' }); return; }
  if (!(s.party ? s.party.includes(pid) : s.invited.has(pid))) return;
  switch (d.t) {
    case 'sesRdy':
      if (s.party || s.ready.includes(pid)) break;
      s.ready.push(pid);
      if (!s.deadline) s.deadline = Date.now() + SES_WAIT * 1000;
      hostCheck(s);
      break;
    case 'sesTeam':
      if (s.party || !hasTeams(s) || s.ready.includes(pid) || (d.team !== 0 && d.team !== 1)) break;
      if (s.teams[pid] === d.team || onSide(s, d.team) >= 5) break;
      s.teams[pid] = d.team;
      hostCheck(s);
      break;
    case 'sesQuit': hostLeave(s, pid); break;
    case 'sesOver':
      if (!s.party) break;
      sessions.delete(s.sid);
      for (const p of s.party) { const rp = remotePlayers.get(p); if (rp && rp.tgt) rp.tgt.b = 0; }   // free again at once
      break;
    case 'sesPause':
      if (!s.party || !!s.paused === !!d.on) break;
      s.paused = d.on;
      sesAll(s, { t: 'sesPaused', on: d.on, by: nameOf(pid) });
      break;
    case 'sesAgain':
      if (!s.party) break;
      sessions.delete(s.sid);
      hostOpen(pid, { kind: s.kind, id: s.id, opts: s.opts, old: s.sid }, s);
      break;
    case 'sd':
      if (!s.party) break;
      if (d.m.t === 'fb' && !s.party.includes('host')) followBall(d.m);   // so onlookers see the match
      if (d.m.t === 'compFx') hostShowFx(s, pid, d.m);
      for (const to of d.lead ? [s.lead] : s.party)
        if (to === 'host') { if (pid !== 'host' || d.lead) sesData(d.m, pid, d.sid); }   // (a new host may referee what it told the old one)
        else if (to !== pid) sesTo(to, { t: 'sd', sid: d.sid, from: pid, m: d.m });
      break;
  }
}

// ==================== every player's side ====================
function sesAsk(m) {
  if (net.mode !== 'host') netSend(m);
  else if (HAND.expect) HAND.queue.push(m);      // others are still finding their way back
  else hostSesMsg('host', m);
}
function compShared(c) { return !!c && !!c.sid && !!net.mode; }
// do I referee this one? (always, when it is only mine)
function isLead(c) { return !c || !c.sid || c.lead === myId(); }
function sesSend(c, m) {
  if (c && !c.sid && m.t === 'compFx') { showFx(m); return; }
  if (c && c.sid && net.mode) sesAsk({ t: 'sd', sid: c.sid, m }); }        // everyone else in it
function sesTellLead(c, m) { if (c && c.sid && net.mode) sesAsk({ t: 'sd', sid: c.sid, lead: 1, m }); }

function reqActivity(kind, id, opts) {
  if (SES.wait) { toast(`You are down for ${activityName(SES.wait.kind, SES.wait.id)} — waiting for the others.`); return; }
  if (COMP.on || mg) { toast('Finish what you are doing first.'); return; }
  sesAsk({ t: 'sesReq', kind, id, opts });
}
function introEl(w) { return w.kind === 'mg' ? mgIntroEl : compIntroEl; }
function hideIntro(relock) {
  const up = [mgIntroEl, compIntroEl].filter(el => el.style.display === 'block');
  for (const el of up) el.style.display = 'none';
  if (up.length) { uiOpen = false; if (relock) grabMouse(); }
}
function introStatus(w) {
  const el = document.getElementById(w.kind === 'mg' ? 'mgIntroStatus' : 'compIntroStatus');
  el.textContent = `${w.n || 0}/${w.tot} players ready` + (w.max < 8 ? ` · room for ${w.max}` : '') +
                   (w.left ? ` · starts in ${w.left}s` : '');
  if (w.kind === 'comp') showTeams(w);
}
// ---- the sides, on the football invitation ----
const teamBtns = [0, 1].map(k => document.getElementById('compTeam' + k));
function showTeams(w) {
  document.getElementById('compTeams').style.display = w.who ? 'block' : 'none';
  if (!w.who) return;
  const label = p => (p.id === myId() ? 'You' : p.name) + (p.ready ? ' ✓' : '');
  teamBtns.forEach((b, k) => {
    const side = w.who.filter(p => p.team === k), mine = side.some(p => p.id === myId());
    b.style.background = TEAM_KIT[k].shirt;
    b.textContent = `${mine ? '✓ ' : ''}${TEAM_KIT[k].name} ${side.length}/5`;
    b.classList.toggle('on', mine);
    b.setAttribute('aria-pressed', mine);
    b.disabled = side.length >= 5 && !mine;
    const list = document.getElementById('compSide' + k);
    list.textContent = '';
    for (const p of side) list.appendChild(document.createElement('div')).textContent = label(p);
  });
  const none = w.who.filter(p => p.team === null);
  document.getElementById('compNoSide').textContent = none.length ? `Not picked yet: ${none.map(label).join(', ')}` : '';
  document.getElementById('compSideNote').textContent = w.opts.useAI ? 'AI players fill the empty places.' : 'No AI players, so each side needs somebody.';
}
teamBtns.forEach((b, team) => b.addEventListener('click', () => {
  const w = SES.wait;
  if (navEl !== b) b.blur();                 // so that Enter still means Ready after a click
  if (w && w.who && introEl(w).style.display === 'block') sesAsk({ t: 'sesTeam', sid: w.sid, team });
}));
function sesReady() {
  const w = SES.wait;
  if (!w || introEl(w).style.display !== 'block') return;
  hideIntro(true);
  sesAsk({ t: 'sesRdy', sid: w.sid });
}
function sesDecline() {
  const w = SES.wait;
  if (!w || introEl(w).style.display !== 'block') return;
  SES.wait = null;
  hideIntro(true);
  sesAsk({ t: 'sesQuit', sid: w.sid });
  toast(`Sitting out ${activityName(w.kind, w.id)}.` + (w.kind === 'comp' ? ' You can watch from the side.' : ''));
}
for (const id of ['mgReadyBtn', 'compReadyBtn']) document.getElementById(id).addEventListener('click', sesReady);
for (const id of ['mgQuitBtn', 'compQuitBtn']) document.getElementById(id).addEventListener('click', sesDecline);
addEventListener('keydown', e => { if (e.key === 'Enter') sesReady(); });

function sesOnMsg(d) {
  const w = SES.wait && SES.wait.sid === d.sid ? SES.wait : null;
  const c = COMP.on && COMP.on.sid === d.sid ? COMP.on : null;
  const g = mg && mg.sid === d.sid ? mg : null;
  switch (d.t) {
    case 'sesGo':
      if (d.old && COMP.on && COMP.on.sid === d.old) endCompetition(null);
      if (d.old && mg && mg.sid === d.old) mgCleanup();
      if (COMP.on || mg || SES.wait) { sesAsk({ t: 'sesQuit', sid: d.sid }); break; }
      closeAllPanels();
      SES.wait = { ...d, n: 0 };
      if (d.kind === 'mg') showMgIntro(minigames[d.id]); else showCompIntro(eventById(d.id), d.opts);
      introStatus(SES.wait);
      break;
    case 'sesN':
      if (!w) break;
      if (introEl(w).style.display !== 'block' && d.n !== w.n) toast(`Waiting for the others... ${d.n}/${d.tot} players ready`);
      Object.assign(w, { n: d.n, tot: d.tot, left: d.left, who: d.who });
      introStatus(w);
      break;
    case 'sesStart': {
      if (!w) { sesAsk({ t: 'sesQuit', sid: d.sid }); break; }
      SES.wait = null;
      const hadPanel = uiOpen;
      hideIntro(false);
      closeAllPanels();
      if (hadPanel) grabMouse();
      if (w.kind === 'mg') mgLaunch(w, d); else compLaunch(w, d);
      break;
    }
    case 'sesEnd':
      if (w) { SES.wait = null; hideIntro(true); toast(d.msg); }
      else if (c) endCompetition(d.msg);
      else if (g) mgFinish(d.msg);
      break;
    case 'sesGone':
      if (c) compPlayerGone(d); else if (g) mgPlayerGone(d);
      break;
    case 'sesPaused':
      if (c) compSetPaused(d.on, d.by); else if (g) mgSetPaused(d.on, d.by);
      break;
    case 'sesPong': HAND.pong = Math.max(HAND.pong, d.n); break;
    case 'sd': sesData(d.m, d.from, d.sid); break;
  }
}
// messages between the players of one game
function sesData(m, from, sid) {
  if (COMP.on && COMP.on.sid === sid) {
    switch (m.t) {
      case 'compUp': applyCompUp(m); break;
      case 'compSet': applySet(m); break;
      case 'compEnd': endCompetition(m.msg); break;
      case 'compFx': spawnRemoteFx(m); break;
      case 'tn': applyTennis(m); break;
      case 'fb': COMP.on.fbWas = COMP.on.fb; COMP.on.fb = m; m.at = performance.now(); break;
      case 'kick': if (isLead(COMP.on) && COMP.on.goals) footKick(COMP.on, COMP.on.field.find(f => f.peer === from), m.vx, m.vz); break;
    }
  } else if (mg && mg.sid === sid) {
    switch (m.t) {
      case 'mgDone': leadMgDone(from, m.ms); break;
      case 'mgCoin': leadCoin(from, m.i, m.gen); break;
      case 'coinGot': if (m.gen === mg.gen[m.i]) { coinTaken(m.i, m.id); coinRespawn(m.i, m.x, m.z); } break;
      case 'mgEnd': mgFinish(m.msg); break;
    }
  }
}

// ---- the football, where a match I am not in is being played ----
const farMatch = { b: null, at: -1e9 };
function followBall(m) { farMatch.b = m.b; farMatch.at = performance.now(); }
function matchElsewhere() { return net.mode === 'host' && performance.now() - farMatch.at < 1500; }

let sesT = 0, fbT = 0;
function sesTick(dt) {
  if (net.mode === 'host' && (sesT -= dt) <= 0) {
    sesT = 1;
    for (const s of [...sessions.values()]) if (!s.party && s.deadline) hostCheck(s);
  }
  const c = COMP.on;
  if (!compShared(c) || !c.goals || !isLead(c) || (fbT -= dt) > 0) return;
  fbT = 0.1;
  // b: the ball and how it is moving; k: which kick-off this is, and what play is stopped for
  sesSend(c, { t: 'fb', b: [ball.x, ball.z, ball.vx, ball.vz].map(v => +v.toFixed(2)), g: [c.goals.us, c.goals.them],
               k: [c.m.n, c.m.st, c.m.side, c.m.kind],
               ai: c.field.filter(f => f.isAI && f.av)
                    .map(f => [+f.px.toFixed(2), +f.pz.toFixed(2), +f.av.group.rotation.y.toFixed(2)]) });
}
function sesReset() {
  sessions.clear();
  if (SES.wait) { SES.wait = null; hideIntro(true); }
}
