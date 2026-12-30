// controls.js — Game controllers, keyboards with no mouse, and menus without a pointer
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

function inPlay() { return document.pointerLockElement === canvasEl; }
function openMenu() { touchRelease(); document.exitPointerLock(); }
function playWord() { return { touch: 'Tap', keys: 'Press Enter', pad: 'Press Start' }[inputMode] || 'Click'; }

// ==================== menus, by arrow keys or controller ====================
// Each panel, the button that backs out of it, and the one to start on
const NAV = [
  ['padKeys', 'padKeysDone', null],
  ['pauseMenu', 'pauseResume', 'pauseResume'],
  ['mgIntro', null, 'mgReadyBtn'],
  ['compIntro', null, 'compReadyBtn'],
  ['fixtures', 'fixCancel', null],
  ['wardrobe', 'wDone', 'wSkin'],
  ['salon', 'sSit', null],
  ['boutique', 'oDone', null],
  ['carbox', 'cDone', null],
  ['scoreboard', 'sbDone', 'sbDone'],
  ['resetConfirm', 'resetNo', 'resetNo'],
  ['overlay', null, null],
].map(([id, back, first]) => ({ id, el: document.getElementById(id), back, first }));
// These read Enter, Backspace and the arrows for themselves
const PUZZLES = ['statueBuild', 'lockPick', 'springGate', 'photoView', 'lettersView'].map(id => document.getElementById(id));

const shown = el => el.getClientRects().length > 0;
function navPanel() { return NAV.find(p => shown(p.el)) || null; }
function navItems(p) { return [...p.el.querySelectorAll('button, input')].filter(el => shown(el) && !el.disabled); }
function isText(el) { return !!el && el.tagName === 'INPUT' && el.type !== 'color'; }

let navEl = null;
function navFocus(el) {
  if (navEl) navEl.classList.remove('navOn');
  navEl = el || null;
  if (navEl) {
    navEl.classList.add('navOn');
    navEl.focus({ preventScroll: true });
    navEl.scrollIntoView({ block: 'nearest' });
  } else if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
}
// What is highlighted now: wherever Tab or a tap has put the focus counts too
function navCurrent(items) {
  if (items.includes(document.activeElement)) return document.activeElement;
  return items.includes(navEl) ? navEl : null;
}
function navStart(p, items) {
  return (p.first && document.getElementById(p.first)) || items.find(el => el.classList.contains('on')) || items.find(el => !isText(el));
}

// The nearest item in that direction, or the next in order if nothing is
function navMove(dx, dy) {
  const p = navPanel();
  if (!p) return;
  const items = navItems(p), cur = navCurrent(items);
  if (!cur) { navFocus(navStart(p, items)); return; }
  if (dx && cur.type === 'color') { navFocus(cur); nextSwatch(cur, dx); return; }
  const mid = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const [cx, cy] = mid(cur);
  let best = null, bd = Infinity;
  for (const el of items) {
    if (el === cur) continue;
    const [x, y] = mid(el);
    const along = (x - cx) * dx + (y - cy) * dy, across = Math.abs((x - cx) * dy) + Math.abs((y - cy) * dx);
    if (along < 6 || (dx && across > 20)) continue;
    const d = along + across * (dy ? 0.6 : 2);
    if (d < bd) { bd = d; best = el; }
  }
  if (!best && dy) best = items[items.indexOf(cur) + dy];
  if (!best && dy) { navFocus(cur); panelScroll(p.el, dy * 70); return; }   // nothing more to choose, but there may be more to read
  navFocus(best || cur);
}
// Move whatever scrolls in this panel: the panel itself, or a list inside it
function panelScroll(el, by) {
  const box = [el, ...el.querySelectorAll('div')].find(b => b.scrollHeight > b.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(b).overflowY));
  if (box) box.scrollTop += by;
  return !!box;
}
const PAGES = { PageUp: -1, PageDown: 1 };
// The letters and the photograph have no use for up and down themselves
function readPanel() { return PUZZLES.find(el => (el.id === 'lettersView' || el.id === 'photoView') && shown(el)); }
function navPress() {
  const p = navPanel();
  if (!p) return;
  const items = navItems(p), el = navCurrent(items);
  if (!el) {
    if (p.id === 'overlay') grabMouse();
    else navFocus(navStart(p, items));
    return;
  }
  if (el.type === 'color') { nextSwatch(el, 1); return; }
  if (isText(el)) { if (inputMode === 'pad') openPadKeys(el); return; }
  const at = items.indexOf(el);
  el.click();
  // some lists are drawn again when pressed: stay on the same row
  if (navPanel() === p && !el.isConnected) navFocus(navItems(p)[at]);
}
function navBack() {
  const p = navPanel();
  if (!p) return;
  if (p.back) document.getElementById(p.back).click();
  else if (p.id === 'overlay') navFocus(null);
}
addEventListener('pointerdown', () => { if (navEl) { navEl.classList.remove('navOn'); navEl = null; } }, true);

// ---- colours, without the colour picker ----
const SWATCHES = {
  skin: ['#fbe3d0', '#f3cda8', '#e0ac7e', '#c68a5c', '#9c6640', '#744628', '#4c2c1a'],
  hair: ['#17120f', '#3a2416', '#6b4223', '#9a6a34', '#d8b45c', '#f0dfa4', '#b5482a', '#8c8c8c', '#e8e8e8', '#7a4ab0', '#3a7ac0', '#d85a94'],
  eye: ['#3a2416', '#6b4a2a', '#6a8a3c', '#3c7a5a', '#3a7ac0', '#7aa8d0', '#707880'],
  any: ['#d03030', '#e07a28', '#e8c93c', '#5aa844', '#2c6e4c', '#38a0a0', '#3a7ac0', '#28407c', '#7a4ab0', '#d85a94',
    '#7a4a2c', '#d8c49a', '#f4f4f4', '#9a9a9a', '#505058', '#1c1c20'],
};
function nextSwatch(el, step) {
  const list = SWATCHES[{ wSkin: 'skin', wHair: 'hair', sHair: 'hair', wEye: 'eye' }[el.id] || 'any'];
  const at = list.indexOf(el.value.toLowerCase());
  el.value = at < 0 ? list[step > 0 ? 0 : list.length - 1] : list[(at + step + list.length) % list.length];
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

// ---- typing a name or a code with a controller ----
const padKeysEl = document.getElementById('padKeys');
let padKeysFor = null;
function padKeysShow() { document.getElementById('padKeysText').textContent = padKeysFor.value || '…'; }
function openPadKeys(input) {
  padKeysFor = input;
  padKeysEl.style.display = 'block';
  padKeysShow();
}
{
  const grid = document.getElementById('padKeysGrid');
  const key = (label, fn, id) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    if (id) { b.id = id; b.className = 'wide'; }
    b.addEventListener('click', fn);
    grid.appendChild(b);
  };
  const edit = v => {
    padKeysFor.value = v.slice(0, padKeysFor.maxLength);
    padKeysFor.dispatchEvent(new Event('input', { bubbles: true }));
    padKeysShow();
  };
  for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789')
    key(c, () => {
      const v = padKeysFor.value;
      edit(v + (padKeysFor.id === 'mpCode' || !v || v.endsWith(' ') ? c : c.toLowerCase()));
    });
  key('Space', () => edit(padKeysFor.value + ' '), 'padKeysSpace');
  key('Delete', () => edit(padKeysFor.value.slice(0, -1)), 'padKeysDel');
  key('Done', () => {
    const input = padKeysFor;
    padKeysEl.style.display = 'none';
    input.dispatchEvent(new Event('change', { bubbles: true }));
    navAt = navPanel();
    navFocus(input);
  }, 'padKeysDone');
}

// ---- a newly opened panel starts with something highlighted ----
let navAt = null;
const navHint = document.getElementById('navHint');
function navTick() {
  const playing = inPlay(), p = playing ? null : navPanel();
  if (p !== navAt) {
    navAt = p;
    if (p && p.id !== 'overlay' && (inputMode === 'pad' || inputMode === 'keys')) navFocus(navStart(p, navItems(p)));
    else if (navEl) navFocus(null);
  }
  const puzzle = !playing && inputMode === 'pad' && PUZZLES.some(shown);
  const hint = puzzle ? `D-pad to choose  ·  ${padName(0)} to use  ·  ${padName(1)} to leave`
    : !p || p.id === 'overlay' ? ''
      : inputMode === 'pad' ? `D-pad to move  ·  ${padName(0)} to select` + (p.back ? `  ·  ${padName(1)} to go back` : '')
        : inputMode === 'keys' ? 'Arrow keys to move  ·  Enter to select' + (p.back ? '  ·  Backspace to go back' : '') : '';
  if (navHint.textContent !== hint) navHint.textContent = hint;
  navHint.style.display = hint ? 'block' : 'none';
}
document.addEventListener('pointerlockchange', () => {
  // a button left with the focus would be pressed again by Space
  if (inPlay()) navFocus(null);
  else lookRelease();
});

// ---- the keyboard in menus ----
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
addEventListener('keydown', e => {
  if (!e.isTrusted || inPlay() || e.metaKey || e.ctrlKey || e.altKey) return;
  const p = navPanel(), read = readPanel();
  if (PAGES[e.code] && (p || read)) { if (panelScroll(p ? p.el : read, PAGES[e.code] * innerHeight * 0.6)) e.preventDefault(); return; }
  if (read && ARROWS[e.code] && ARROWS[e.code][1]) { panelScroll(read, ARROWS[e.code][1] * 70); e.preventDefault(); return; }
  if (!p) return;
  const typing = isText(e.target), dir = ARROWS[e.code];
  const take = () => { e.preventDefault(); e.stopPropagation(); };
  if (dir) {
    if (typing && dir[0]) return;          // moving along the word
    navMove(...dir);
    e.preventDefault();
  } else if (e.code === 'Enter' || e.code === 'NumpadEnter') {
    if (typing) { navFocus(null); return; }   // finished typing; the box still gets its Enter
    const el = navCurrent(navItems(p));
    if (!el && p.id !== 'overlay') return;
    take();
    if (!e.repeat) navPress();
  } else if (e.code === 'Escape' || (e.code === 'Backspace' && !typing)) {
    if (!p.back || e.repeat) return;
    take();
    navBack();
  } else if (e.code === 'KeyM' && !typing && p.id === 'overlay' && !e.repeat) { take(); grabMouse(); }
  else if (e.code === 'Space' && e.repeat) e.preventDefault();
}, true);

// ==================== looking round with the arrow keys ====================
const lookHeld = {};
function lookRelease() { for (const k in ARROWS) lookHeld[k] = 0; }
lookRelease();
// With a mouse the arrows still walk, as they always have
function arrowsLook() { return inputMode === 'keys' || (inputMode === 'mouse' && !mouseLock); }
addEventListener('keydown', e => {
  if (!e.isTrusted || !inPlay()) return;
  if (e.code === 'Space') e.preventDefault();
  if (ARROWS[e.code]) {
    e.preventDefault();
    if (arrowsLook()) { keys[e.code] = false; lookHeld[e.code] = lookHeld[e.code] || 0.001; }
  } else if ((e.code === 'KeyM' && !e.metaKey && !e.ctrlKey) || e.code === 'Escape') {
    if (!e.repeat) { e.preventDefault(); openMenu(); }
  }
});
addEventListener('keyup', e => {
  if (ARROWS[e.code]) lookHeld[e.code] = 0;
  // Safari never reports keys let go of while Cmd is down
  if (e.key === 'Meta') { lookRelease(); for (const k in keys) keys[k] = false; }
});
addEventListener('blur', lookRelease);

// ---- the quest log, read while still walking about ----
function questsScroll() { return questsOpen && questListEl.scrollHeight > questListEl.clientHeight + 4; }
addEventListener('wheel', e => {
  if (!questsOpen || (!inPlay() && !questPanel.contains(e.target))) return;
  e.preventDefault();
  questListEl.scrollTop += e.deltaY * [1, 34, questListEl.clientHeight][e.deltaMode || 0];
}, { passive: false });
// Up and down belong to the log from the press to letting go, so they neither walk
// nor turn; a key that was already walking when it opened goes on walking
const logHeld = { ArrowUp: false, ArrowDown: false };
addEventListener('keydown', e => {
  if (!e.isTrusted || !inPlay() || e.metaKey || e.ctrlKey || e.altKey || !questsScroll()) return;
  if (PAGES[e.code]) { e.preventDefault(); questListEl.scrollTop += PAGES[e.code] * questListEl.clientHeight * 0.85; }
  else if (e.code in logHeld && !e.repeat) { logHeld[e.code] = true; questListEl.scrollTop += ARROWS[e.code][1] * 40; }
}, true);
addEventListener('keydown', e => { if (logHeld[e.code]) keys[e.code] = false; });
addEventListener('keyup', e => { if (e.code in logHeld) logHeld[e.code] = false; });
addEventListener('blur', () => { logHeld.ArrowUp = logHeld.ArrowDown = false; });

function lookTick(dt) {
  if (!inPlay()) return;
  for (const k in logHeld) {
    if (!logHeld[k]) continue;
    keys[k] = false; lookHeld[k] = 0;
    if (questsOpen) questListEl.scrollTop += ARROWS[k][1] * 500 * dt;
  }
  // a tap nudges the view, holding speeds up: enough control to aim a bow
  const push = k => {
    if (!lookHeld[k]) return 0;
    lookHeld[k] += dt;
    return Math.min(1, 0.2 + lookHeld[k] * 2.2);
  };
  const x = push('ArrowRight') - push('ArrowLeft'), y = push('ArrowDown') - push('ArrowUp');
  turnView(x * 2.4 * dt, y * 1.5 * dt);
}

// ==================== game controllers ====================
// Standard layout: 0 A, 1 B, 2 X, 3 Y, 6 / 7 triggers, 8 Back, 9 Start, 12-15 D-pad
const PAD = { index: null, sony: false, was: [], jump: false, dir: '', next: 0, still: new Map() };
function padName(b) { return (PAD.sony ? ['✕', '○', '□', '△'] : ['A', 'B', 'X', 'Y'])[b]; }
function padWords(s) {
  if (inputMode !== 'pad') return s;
  return s.replace(/W \/ S/g, 'Stick up / down').replace(/A \/ D/g, 'left / right').replace('W A S D', 'Left stick').replace('hold S ', 'hold the stick down ')
    .replace('Arrow keys and Enter', `D-pad and ${padName(0)}`).replace('Enter when', `${padName(0)} when`)
    .replace(/\bSpace\b/g, padName(0)).replace(/\bQ\b/g, padName(3)).replace(/\bE\b/g, padName(2));
}
function padPressed(b) { return !!b && (b.pressed || b.value > 0.5); }
// An axis already hard over when first seen is a trigger at rest, not a stick
function padAxis(pad, i) {
  const v = pad.axes[i] || 0;
  if (pad.mapping === 'standard') return v;
  const key = pad.index + ':' + i;
  if (!PAD.still.has(key)) PAD.still.set(key, Math.abs(v) < 0.5);
  return PAD.still.get(key) ? v : 0;
}
// Ignore the wobble round the middle, then run smoothly from 0 to 1
function padStick(pad, i) {
  const x = padAxis(pad, i), y = padAxis(pad, i + 1), len = Math.hypot(x, y);
  if (len < 0.18) return [0, 0];
  const k = Math.min(1, (len - 0.18) / 0.77) / len;
  return [x * k, y * k];
}
function padBusy(pad) {
  return pad.buttons.some(padPressed) || [0, 1, 2, 3].some(i => Math.abs(padAxis(pad, i)) > 0.5);
}
// The controller in use, or another one as soon as somebody picks it up
function findPad() {
  if (document.hidden || !navigator.getGamepads) return null;
  let pads = [];
  try { pads = [...navigator.getGamepads()].filter(p => p && p.connected); } catch (e) { /* not allowed in this frame */ }
  let pad = pads.find(p => p.index === PAD.index);
  if (!pad || !padBusy(pad)) {
    const other = pads.find(p => p !== pad && padBusy(p));
    if (other) { pad = other; PAD.was = []; }
  }
  if (!pad || pad.index === PAD.index) return pad || null;
  PAD.index = pad.index;
  PAD.sony = /dual ?(sense|shock)|playstation|054c/i.test(pad.id);
  for (const el of document.querySelectorAll('[data-pad]')) el.textContent = padName(+el.dataset.pad);
  return pad;
}
function padTick(dt) {
  const pad = findPad();
  if (!pad) return;
  if (inputMode !== 'pad') {
    if (!padBusy(pad)) { PAD.was = []; return; }
    setInput('pad');
    lookRelease();
  }
  const now = pad.buttons.map(padPressed), hit = i => now[i] && !PAD.was[i];
  const [lx, ly] = padStick(pad, 0), [rx, ry] = padStick(pad, 2);
  const dx = (now[15] ? 1 : 0) - (now[14] ? 1 : 0), dy = (now[13] ? 1 : 0) - (now[12] ? 1 : 0);

  if (inPlay()) {
    const steering = driving || horse || rowing;
    const scroll = questsScroll();
    const trigger = i => pad.buttons[i] ? pad.buttons[i].value : 0;
    // a thumb pushing straight ahead should not also steer
    stick.x = Math.max(-1, Math.min(1, (steering && Math.abs(lx) < 0.15 ? 0 : lx) + dx));
    stick.y = Math.max(-1, Math.min(1, -ly - (scroll ? 0 : dy) + (steering ? trigger(7) - trigger(6) : 0)));
    if (scroll) questListEl.scrollTop += dy * 500 * dt;
    // gentle near the middle, quick at the edge
    turnView(rx * Math.abs(rx) * 3.2 * dt, ry * Math.abs(ry) * 2.1 * dt);
    if (hit(0)) PAD.jump = true;
    if (!now[0]) PAD.jump = false;
    keys.Space = PAD.jump;
    if (hit(3)) touchPress('KeyQ');
    if (hit(2) || (hit(7) && (!steering || rowing))) touchPress('KeyE');
    else if (hit(8) || hit(9)) {
      if (pausableKind()) touchPress('KeyX');
      else openMenu();
    }
    PAD.dir = 'held';   // a stick still pushed when a panel opens does not move it
  } else {
    if (stick.x || stick.y || PAD.jump) { touchRelease(); PAD.jump = false; }
    // one step per push, repeating while held
    const mx = dx || (Math.abs(lx) > 0.55 && Math.abs(lx) > Math.abs(ly) ? Math.sign(lx) : 0);
    const my = mx ? 0 : dy || (Math.abs(ly) > 0.55 ? Math.sign(ly) : 0);
    const dir = mx || my ? `${mx},${my}` : '', t = performance.now();
    const step = dir && PAD.dir !== 'held' && (dir !== PAD.dir || t > PAD.next);
    if (step) PAD.next = t + (dir === PAD.dir ? 130 : 380);
    if (!dir || PAD.dir !== 'held') PAD.dir = dir;
    if (PUZZLES.some(shown)) {
      const read = my && readPanel();
      if (step && read) panelScroll(read, my * 70);
      else if (step) touchPress(Object.keys(ARROWS).find(k => ARROWS[k][0] === mx && ARROWS[k][1] === my));
      if (hit(0)) touchPress('Enter');
      else if (hit(1)) touchPress('Backspace');
    } else {
      const p = navPanel();
      if (step) navMove(mx, my);
      if (hit(0)) navPress();
      else if (hit(1)) navBack();
      else if (hit(9) && p) {
        if (p.id === 'overlay') grabMouse();
        else if (p.id === 'pauseMenu') navBack();
      }
    }
  }
  PAD.was = now;
}
addEventListener('gamepaddisconnected', e => {
  PAD.still.clear();
  if (e.gamepad.index !== PAD.index) return;
  PAD.index = null;
  PAD.was = [];
  if (inputMode !== 'pad') return;
  touchRelease();
  toast('Controller disconnected.');
  // stop, rather than leave the player stood there with nothing to steer them
  if (inPlay()) { if (pausableKind()) touchPress('KeyX'); else openMenu(); }
  setInput(touchFirst() ? 'touch' : 'mouse');
});

function controlsTick(dt) {
  padTick(dt);
  lookTick(dt);
  navTick();
}
