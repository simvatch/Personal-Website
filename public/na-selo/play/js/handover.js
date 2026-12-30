// handover.js — Keeps the lobby going when the host leaves
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

// The host keeps a list of who joined and when. If the host goes, the first on
// the list takes over the same code, then the second if they are gone too, and
// so on. Everybody else reconnects to that code, and games in progress carry on.
const HAND = { order: [], on: false, queue: [], goneName: '', heard: 0, expect: null,
               said: [], calm: 0, pings: 0, pong: 0 };
const GONE = 'gone';                 // stands in for the old host's id
const HAND_TURN = 5000;              // how long each stand-in gets before the next one steps up
const HAND_GIVE_UP = 60000;

// ---- noticing that the host has gone ----
function hostSendOrder() {
  HAND.order = net.conns.map(c => c.peer);
  hostBroadcast({ t: 'order', o: HAND.order });
}
// a closed tab says so on its way out, rather than leaving everyone to time out
addEventListener('pagehide', () => {
  if (!net.peer) return;
  if (net.mode === 'host') hostBroadcast({ t: 'bye' });
  else netSend({ t: 'bye' });
  net.peer.destroy();
});
// How long silence may last. A computer that is only busy goes quiet too, but its
// connection still answers for it, so that one is given a good while longer.
function silenceLimit(conn) {
  const pc = conn && conn.peerConnection, s = pc && pc.iceConnectionState;
  return s === 'disconnected' || s === 'failed' || s === 'closed' ? 6000 : 15000;
}
let beatAt = 0, beats = 0;
setInterval(() => {
  const now = performance.now(), slept = now - beatAt > 5000, say = beats++ % 2 === 0;
  beatAt = now;
  if (net.mode === 'host') {
    if (say) hostBroadcast({ t: 'hb' });
    // a crash or a dead connection says nothing, so silence counts as leaving
    for (const c of net.conns.slice())
      if (slept) c.heard = now;          // it was this computer that went quiet, not them
      else if (now - c.heard > silenceLimit(c)) { hostDrop(c); c.close(); }
    return;
  }
  if (net.mode !== 'client' || HAND.on) return;
  if (say && net.host && net.host.open) net.host.send({ t: 'hb' });
  if (slept) HAND.heard = now;           // the same here: read what has come in meanwhile first
  else if (now - HAND.heard > silenceLimit(net.host)) hostLost();
}, 1000);

// ---- results that must not get lost ----
// It takes some seconds to notice that the host has gone, and whatever was said to it
// meanwhile is lost. Results are kept for a while, to be said again to the new host.
// Hearing one twice does no harm: a round, a win or a coin only ever counts once.
const HAND_KEEP = 40000;
const HAND_RESULTS = /^(compSet|compEnd|mgDone|mgEnd|mgCoin|coinGot)$/;
function handNote(m) {
  if (m.t !== 'sesOver' && m.t !== 'sesQuit' && !(m.t === 'sd' && HAND_RESULTS.test(m.m.t))) return;
  const now = performance.now();
  HAND.said = HAND.said.filter(s => now - s.at < HAND_KEEP);
  HAND.said.push({ at: now, m });
}
// Whoever referees asks this before calling a result: is the host still there to pass
// it on? If not, the call waits until the new host is ready and everyone has had a
// moment to say what they did in between. Ask again every frame until it is true.
function sureOfHost(g) {
  if (!compShared(g)) return true;
  const now = performance.now();
  if (HAND.on || HAND.settling || HAND.expect || now < HAND.calm) { g.ask = null; return false; }
  if (net.mode === 'host') return true;
  if (g.ask && HAND.pong >= g.ask.n) { g.ask = null; return true; }
  if (!g.ask) g.ask = { n: ++HAND.pings, at: -1e9 };
  if (now - g.ask.at > 3000) { g.ask.at = now; netSend({ t: 'sesPing', n: g.ask.n }); }
  return false;
}
function handCalm() { HAND.calm = performance.now() + 1500; }

// ---- finding the new host, or becoming it ----
// The host has only just gone, so what the others are doing arrives with a gap in it
function handingOver() { return !!HAND.since && performance.now() - HAND.since < 5000; }
function hostLost() {
  if (net.mode !== 'client' || HAND.on) return;
  HAND.on = true;
  HAND.since = performance.now();
  HAND.queue = HAND.said.filter(s => HAND.since - s.at < HAND_KEEP).map(s => s.m);
  HAND.said = [];
  const old = remotePlayers.get('host');
  HAND.goneName = old ? old.name : 'The host';
  const conn = net.host;
  net.host = null;
  if (conn) try { conn.close(); } catch (e) { /* already closed */ }
  if (SES.wait) { SES.wait = null; hideIntro(true); }   // an invitation goes with whoever sent it
  toast(`${HAND.goneName} left — finding a new host...`);
  handTry();
}
function handTry() {
  if (!HAND.on) return;
  const waited = performance.now() - HAND.since;
  if (waited > HAND_GIVE_UP) { HAND.on = false; mpStatus('Lost the connection to the others.'); clientReset(); return; }
  const place = Math.max(0, HAND.order.indexOf(net.peer.id));
  if (waited >= place * HAND_TURN) handHost(); else handJoin();
}
function handAgain() { if (HAND.on) setTimeout(handTry, 700); }

function handHost() {
  const peer = new Peer('villagewalk-' + net.code);
  let settled = false;
  peer.on('open', () => {
    if (settled || !HAND.on) { peer.destroy(); return; }
    settled = true;
    takeOver(peer);
  });
  peer.on('error', () => {           // the code is still taken: somebody is hosting it
    if (settled) return;
    settled = true;
    peer.destroy();
    if (HAND.on) handJoin();
  });
}
function handJoin() {
  if (net.peer.disconnected && !net.peer.destroyed) net.peer.reconnect();
  let settled = false;
  const fail = () => { if (settled) return; settled = true; handAgain(); };
  let conn = null;
  try { conn = net.peer.connect('villagewalk-' + net.code, { reliable: true }); } catch (e) { /* retried below */ }
  if (!conn) { fail(); return; }
  // no connection, or nobody answering on the other end: hang up and try again
  setTimeout(() => {
    if (!HAND.on || (settled && net.host !== conn)) return;
    settled = true;
    net.host = null;
    conn.close();
    handAgain();
  }, 4000);
  HAND.fail = fail;                  // 'no such host' arrives on the peer, not the connection
  conn.on('open', () => {
    if (settled || !HAND.on) { conn.close(); return; }
    settled = true;
    net.host = conn;
    wireToHost(conn);
    conn.send({ t: 'hi', back: 1, ap: myAp, scores: myScores, pairs: myPairs, pose: { ...myPose(), ts: poseTime() }, ses: gameCard() });
  });
  conn.on('error', fail);
}
// the game I am in the middle of, so a new host knows it is on
function gameCard() {
  const c = COMP.on && COMP.on.sid ? COMP.on : mg;
  if (!c || !c.sid) return null;
  const comp = c === COMP.on;
  return { sid: c.sid, kind: comp ? 'comp' : 'mg', id: comp ? c.ev.id : c.g, court: c.court, lead: c.lead,
           opts: comp ? { sets: c.sets, useAI: c.useAI, diff: c.diff, goals: c.target } : {}, paused: !!c.paused,
           teams: comp && c.goals ? Object.fromEntries(c.field.filter(f => f.isMe || f.peer).map(f => [f.isMe ? myId() : f.peer, f.team])) : undefined,
           party: comp ? c.field.filter(f => (f.isMe || f.peer) && !f.gone).map(f => f.isMe ? myId() : f.peer) : c.party.slice() };
}
function keepGame(card) {
  if (!card || sessions.has(card.sid)) return;
  const place = placeOf(card.kind, card.id);
  if (!place) return;
  sessions.set(card.sid, { ...card, key: place.key + (card.court || ''), max: place.max, by: card.party[0],
                           invited: new Set(card.party), ready: card.party.slice() });
  sesNo = Math.max(sesNo, card.sid);
}

// ---- the old host, back after losing the connection ----
// Somebody else runs the lobby by now, so come back in as a guest, last in line.
function stepDown() {
  const code = net.code;
  clientReset();
  toast('Someone else took over as host while you were away — rejoining...');
  HAND.retry = 10;                   // the new host may only just be getting started
  joinGame(code);
}

// ---- the new host's side ----
// Swap one player's id for another everywhere it is kept
function renameId(from, to) {
  const swap = id => id === from ? to : id;
  const rp = remotePlayers.get(from);
  if (rp) { remotePlayers.delete(from); rp.id = to; remotePlayers.set(to, rp); }
  if (COMP.on && COMP.on.sid) {
    COMP.on.lead = swap(COMP.on.lead);
    COMP.on.party = COMP.on.party.map(swap);
    for (const f of COMP.on.field) if (f.peer) f.peer = swap(f.peer);
  }
  if (mg) {
    mg.lead = swap(mg.lead);
    mg.party = mg.party.map(swap);
    if (from in mg.tally) { mg.tally[to] = mg.tally[from]; delete mg.tally[from]; }
  }
  for (const c of worldCars) c.driver = swap(c.driver);
  for (const h of horses) h.rider = swap(h.rider);
  boat.crew = boat.crew.map(swap);
  if (mpQ.aBy) mpQ.aBy = swap(mpQ.aBy);
}
function takeOver(peer) {
  const was = net.peer.id, card = gameCard();
  HAND.on = false;
  HAND.was = was;
  const old = net.peer;
  net.peer = peer;
  net.mode = 'host'; net.conns = []; net.host = null;
  old.destroy();
  if (card) handCard(card);
  renameId('host', GONE);
  renameId(was, 'host');
  removeRemote(GONE);
  sessions.clear();
  keepGame(card);
  sesNo += 100;                      // clear of any the old host had handed out
  vehNet.on = false;                 // the traffic is mine to drive now, from where it had got to
  for (const v of vehicles) delete v.sT;
  mpQ.aT = performance.now();
  remoteScores.clear();
  HAND.expect = new Set(remotePlayers.keys());
  wireHost(peer);
  showHostCode();
  updateMpHud(); renderQuests();
  toast(`${HAND.goneName} left — you are the host now. The code is still ${net.code}.`);
  if (HAND.expect.size) HAND.timer = setTimeout(handDone, HAND_TURN * 1.6); else handDone();
}
// ids as a client that has not caught up yet still knows them
function handId(id) { return id === 'host' ? GONE : id === HAND.was ? 'host' : id; }
function handCard(card) {
  card.party = card.party.map(handId);
  card.lead = handId(card.lead);
  if (card.teams) card.teams = Object.fromEntries(Object.entries(card.teams).map(([id, k]) => [handId(id), k]));
}
// Somebody from the old lobby is back
function handBack(conn, d) {
  const rp = remotePlayers.get(conn.peer);
  if (!HAND.expect || !HAND.expect.delete(conn.peer) || !rp) return false;
  net.conns.push(conn);
  rp.pairs = d.pairs || {};
  heardPose(rp, d.pose && d.pose.m !== undefined ? d.pose : { ...rp.tgt, fr: undefined, ts: undefined, ...d.pose });
  rp.fresh = true;
  remoteScores.set(conn.peer, d.scores || null);
  if (d.ses) { handCard(d.ses); keepGame(d.ses); }
  conn.send({ t: 'moved', was: HAND.was });
  if (!HAND.expect.size) handDone();
  return true;
}
// Everyone who is coming back is back: drop the rest and let the games go on
function handDone() {
  if (!HAND.expect) return;
  clearTimeout(HAND.timer);
  const lost = [...HAND.expect];
  HAND.expect = null;
  // whoever joined first is still next in line
  const place = c => { const i = HAND.order.indexOf(c.peer); return i < 0 ? 1e9 : i; };
  net.conns.sort((a, b) => place(a) - place(b));
  hostSendOrder();
  for (const pid of lost) hostForget(pid);
  worldCars.forEach((c, i) => { if (c.driver === GONE && !c.temp) hostFreeCar(c, i); });
  horses.forEach((h, i) => { if (h.rider === GONE) hostFreeHorse(h, i); });
  hostCrew(boat.crew.filter(id => id !== GONE));
  hostBroadcast({ t: 'cars', cars: carsSnapshot() });
  hostBroadcast({ t: 'horses', horses: horses.map((h, i) => horseMsg(i)) });
  hostBroadcast({ t: 'settled' });
  handCalm();
  hostSesDrop(GONE);                 // first, so that what follows reaches whoever referees now
  handFlush();
  sendCompUp();                      // anything I said before I knew the host had gone was lost
  hostBroadcastBoard();
  hostSyncTeamStart();
}
// things said while nobody was listening
function handFlush() {
  const q = HAND.queue;
  HAND.queue = [];
  for (const m of q) if (!m.m || (m.m.t !== 'fb' && m.m.t !== 'tn')) sesAsk(m);     // (the match itself moves on: see sesTick, shotSeen)
}

// ---- everybody else's side ----
function handMoved(d) {
  HAND.on = false;
  HAND.settling = true;
  renameId('host', GONE);
  renameId(d.was, 'host');
  removeRemote(GONE);
  updateMpHud();
  toast(`${HAND.goneName} left — ${nameOf('host')} is the host now.`);
}
