// touch.js — Which controls are in use, and on-screen ones for phones and tablets
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

const TOUCH = { on: false, locked: false, look: { x: 0, y: 0 } };
const canvasEl = renderer.domElement;
// How the game is being played: 'mouse' (with a keyboard), 'keys' (a keyboard and
// no mouse, like many iPad cases), 'touch' or 'pad' (a game controller)
let inputMode = 'mouse';
let mouseSeen = false, lastKeyAt = -1e9;
const mouseLock = canvasEl.requestPointerLock;   // missing on some tablets

// ---- a stand-in for the mouse lock, which phones and tablets do not have ----
{
  const doc = Document.prototype;
  const native = Object.getOwnPropertyDescriptor(doc, 'pointerLockElement');
  const leave = doc.exitPointerLock;
  const fire = () => document.dispatchEvent(new Event('pointerlockchange'));
  Object.defineProperty(document, 'pointerLockElement', {
    configurable: true,
    get: () => TOUCH.locked ? canvasEl : native ? native.get.call(document) : null,
  });
  canvasEl.requestPointerLock = function () {
    if (inputMode === 'mouse' && mouseLock) return mouseLock.call(canvasEl);
    TOUCH.locked = true;
    fire();
    return Promise.resolve();
  };
  document.exitPointerLock = function () {
    if (!TOUCH.locked) { if (leave) leave.call(document); return; }
    TOUCH.locked = false;
    fire();
  };
  // clicking the view after using a controller takes the real mouse lock
  canvasEl.addEventListener('mousedown', () => {
    if (!TOUCH.locked || inputMode !== 'mouse' || !mouseLock) return;
    const p = mouseLock.call(canvasEl);
    if (p && p.catch) p.catch(() => { /* carry on without it */ });
  });
  document.addEventListener('pointerlockchange', () => {
    if (TOUCH.locked && native && native.get.call(document) === canvasEl) TOUCH.locked = false;
  });
}

// ---- when to show the controls ----
// Touch is the main way in, and nothing finer (a mouse, or a keyboard case's
// trackpad) is attached.
function touchFirst() {
  const has = q => window.matchMedia(q).matches;
  return navigator.maxTouchPoints > 0 && has('(pointer: coarse)') && !(has('(any-pointer: fine)') && has('(any-hover: hover)'));
}
document.addEventListener('pointerlockchange', () => {
  document.body.classList.toggle('inPlay', TOUCH.locked);
  if (!TOUCH.locked) touchRelease();
});
function setInput(mode) {
  if (inputMode === mode) return;
  inputMode = mode;
  TOUCH.on = mode === 'touch';
  document.body.classList.toggle('touch', TOUCH.on);
  document.body.classList.toggle('arrows', mode === 'keys');
  document.body.classList.toggle('pad', mode === 'pad');
  if (questsOpen) questsMore();   // its hint names the buttons
  touchRelease();
}
// A real key press means a keyboard is attached: put the other controls away
addEventListener('keydown', e => {
  if (!e.isTrusted || (e.target && e.target.tagName === 'INPUT')) return;
  if (!/^(Key[A-Z]|Arrow\w+|Space|Enter|Tab|Escape|Backspace)$/.test(e.code)) return;
  lastKeyAt = performance.now();
  const mode = mouseSeen || window.matchMedia('(pointer: fine)').matches ? 'mouse' : 'keys';
  if (inputMode === mode) return;
  setInput(mode);
  keys[e.code] = true;   // the switch let go of every key, this one included
});
// ... a finger on the screen brings the sticks back, unless it is only dragging
// the view round while the other hand is on the keys
addEventListener('pointerdown', e => {
  if (e.pointerType === 'touch') {
    mouseSeen = false;
    if (inputMode === 'keys' && performance.now() - lastKeyAt < 8000) return;
    setInput('touch');
  } else if (e.pointerType === 'mouse') { mouseSeen = true; setInput('mouse'); }
}, true);
// ... and a mouse or trackpad on the move means there is one after all
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || mouseSeen) return;
  mouseSeen = true;
  if (inputMode === 'keys') setInput('mouse');
}, true);

// ---- instructions that name keys, reworded for fingers ----
function touchWords(s) {
  if (!TOUCH.on) return padWords(s);
  return s.replace(/W \/ S/g, 'Stick up / down').replace(/A \/ D/g, 'left / right')
    .replace('W A S D', 'Left stick').replace('hold S ', 'hold the stick down ').replace('E or Space', 'E or Jump')
    .replace('Tap Space to jump', 'Tap Jump to clear them').replace('Space to clear them', 'Tap Jump to clear them')
    .replace('Enter when', 'tap Set the pin when').replace('Arrow keys and Enter', 'Tap a stone');
}

// ---- letting go ----
// Phones sometimes never say that a finger was lifted (a swipe from the edge, a
// call, the controls being hidden under it). So every touch also checks which
// fingers are really on the glass, and anything held by one that is not lets go.
const touchHolds = [];   // { el, held(), drop() }
function touchCheck(e) {
  const down = e && e.touches ? [...e.touches] : [];
  for (const h of touchHolds) if (h.held() && !down.some(t => h.el.contains(t.target))) h.drop();
}
for (const t of ['touchstart', 'touchend', 'touchcancel']) addEventListener(t, touchCheck, { capture: true, passive: true });
for (const t of ['blur', 'pagehide']) addEventListener(t, () => touchCheck());
document.addEventListener('visibilitychange', () => { if (document.hidden) touchCheck(); });
document.addEventListener('pointerlockchange', () => { if (!TOUCH.locked) touchCheck(); });
function touchCapture(el, id) {
  try { el.setPointerCapture(id); } catch { /* already lifted: touchCheck lets go */ }
}

// ---- the sticks ----
const touchKeys = ['KeyW', 'KeyA', 'KeyS', 'KeyD'];
function touchRelease() {
  for (const k of touchKeys) keys[k] = false;
  keys.Space = false;
  stick.x = stick.y = 0;
  TOUCH.look.x = TOUCH.look.y = 0;
  for (const knob of document.querySelectorAll('.stick i')) knob.style.transform = '';
}
function makeStick(id, move) {
  const base = document.getElementById(id), knob = base.querySelector('i');
  let finger = null;
  const at = e => {
    const r = base.getBoundingClientRect(), R = r.width / 2;
    let x = (e.clientX - r.left - R) / (R * 0.7), y = (e.clientY - r.top - R) / (R * 0.7);
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    knob.style.transform = `translate(${x * R * 0.55}px, ${y * R * 0.55}px)`;
    move(x, y);
  };
  base.addEventListener('pointerdown', e => {
    finger = e.pointerId;   // the newest finger always takes the stick
    touchCapture(base, finger);
    at(e);
  });
  base.addEventListener('pointermove', e => { if (e.pointerId === finger) at(e); });
  const drop = () => {
    finger = null;
    knob.style.transform = '';
    move(0, 0);
  };
  const up = e => { if (e.pointerId === finger) drop(); };
  touchHolds.push({ el: base, held: () => finger !== null, drop });
  base.addEventListener('pointerup', up);
  base.addEventListener('pointercancel', up);
}
makeStick('stickMove', (x, y) => {
  keys.KeyW = y < -0.38; keys.KeyS = y > 0.38;
  keys.KeyA = x < -0.38; keys.KeyD = x > 0.38;
});
makeStick('stickLook', (x, y) => {
  // gentle near the middle, quick at the edge
  TOUCH.look.x = x * Math.abs(x); TOUCH.look.y = y * Math.abs(y);
});
function turnView(right, down) {
  yaw -= right;
  pitch = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, pitch - down));
}
function touchTick(dt) {
  if (!TOUCH.on || !TOUCH.locked) return;
  turnView(TOUCH.look.x * 2.8 * dt, TOUCH.look.y * 1.9 * dt);
  const e = document.getElementById('btnE');
  e.classList.toggle('live', promptEl.style.display === 'block' || rowing);
  document.getElementById('btnX').style.display = pausableKind() ? 'block' : 'none';
}

// ---- dragging anywhere else looks around too ----
{
  let finger = null, lx = 0, ly = 0;
  canvasEl.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  canvasEl.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || finger !== null) return;
    finger = e.pointerId; lx = e.clientX; ly = e.clientY;
    touchCapture(canvasEl, finger);
  });
  canvasEl.addEventListener('pointermove', e => {
    if (e.pointerId !== finger || !TOUCH.locked) return;
    turnView((e.clientX - lx) * 0.0055, (e.clientY - ly) * 0.0055);
    lx = e.clientX; ly = e.clientY;
  });
  const up = e => { if (e.pointerId === finger) finger = null; };
  canvasEl.addEventListener('pointerup', up);
  canvasEl.addEventListener('pointercancel', up);
  touchHolds.push({ el: canvasEl, held: () => finger !== null, drop: () => { finger = null; } });
}

// ---- the buttons ----
function touchPress(code) {
  const key = code === 'Enter' || code === 'Backspace' ? code : code.replace('Key', '').toLowerCase();
  for (const type of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(type, { code, key }));
}
for (const b of document.querySelectorAll('[data-press]'))
  b.addEventListener(b.closest('#touchPad, #lockPick') ? 'pointerdown' : 'click', e => { e.preventDefault(); touchPress(b.dataset.press); });
{
  const jump = document.getElementById('btnJump');
  let jumping = false;
  const land = () => { keys.Space = jumping = false; };
  touchHolds.push({ el: jump, held: () => jumping, drop: land });
  jump.addEventListener('pointerdown', e => { e.preventDefault(); keys.Space = jumping = true; });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) jump.addEventListener(t, land);
  document.getElementById('btnMenu').addEventListener('click', () => { touchRelease(); document.exitPointerLock(); });
}
promptEl.addEventListener('click', () => { if (rowing) leaveBoat(); else touchPress('KeyE'); });    // afloat it only ever offers the bank
addEventListener('contextmenu', e => { if (TOUCH.on) e.preventDefault(); });

// ---- the puzzles, by tapping ----
sbPartsEl.addEventListener('click', e => {
  const row = [...sbPartsEl.children].indexOf(e.target.closest('.part'));
  if (row < 0 || statuePieces[sbListOrder[row]].visible) return;
  sbPos = row;
  drawStatueBuild();
});
document.getElementById('gateCanvas').addEventListener('click', e => {
  const r = e.currentTarget.getBoundingClientRect();
  const cell = v => Math.max(0, Math.min(2, Math.floor((v * 240 - 18) / 68)));
  GATE.cur = cell((e.clientY - r.top) / r.height) * 3 + cell((e.clientX - r.left) / r.width);
  gatePress();
  drawGate();
});

setInput(touchFirst() ? 'touch' : window.matchMedia('(any-pointer: none)').matches ? 'keys' : 'mouse');
