// quests.js — NPCs, single-player quests, story content, interactions
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

// ---------- NPCs ----------
const npcs = [];

const BUBBLE = { font: 42, line: 50, padX: 30, padY: 22, tail: 26, size: 0.010 };
// A long line is split into two or three of much the same length
function bubbleLines(text) {
  const n = Math.min(3, Math.ceil(text.length / 34)), out = [''];
  for (const word of text.split(' ')) {
    const i = out.length - 1;
    if (out[i] && out[i].length + word.length / 2 > text.length / n && out.length < n) out.push(word);
    else out[i] += (out[i] ? ' ' : '') + word;
  }
  return out;
}
function makeBubble(text) {
  const { font, line, padX, padY, tail, size: s } = BUBBLE, lines = bubbleLines(text);
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
  ctx.font = `bold ${font}px Georgia, serif`;
  canvas.width = Math.ceil(Math.max(...lines.map(l => ctx.measureText(l).width)) + padX * 2);
  canvas.height = font + (lines.length - 1) * line + padY * 2 + tail;

  const tex = new THREE.CanvasTexture(canvas);
  const sprMat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthTest: false });
  const spr = new THREE.Sprite(sprMat);
  spr.renderOrder = 999;
  spr.scale.set(canvas.width * s, canvas.height * s, 1);
  spr.center.y = 0.5 * (font + padY * 2 + tail) / canvas.height;     // more lines go upwards, off the face
  spr.userData.lines = lines;
  drawBubble(spr, 0.5);
  return spr;
}
// `at` is how far along the bottom the tail hangs, from 0 to 1
function drawBubble(spr, at) {
  const { font, line, padY, tail } = BUBBLE, lines = spr.userData.lines, tex = spr.material.map, canvas = tex.image;
  const ctx = canvas.getContext('2d');
  spr.userData.tail = at;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const w = canvas.width, bh = canvas.height - tail, r = 20, mid = Math.max(r + 18, Math.min(w - r - 18, w * at));
  ctx.fillStyle = 'rgba(255,252,240,0.96)';
  ctx.strokeStyle = 'rgba(74,58,40,0.9)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(r, 3);
  ctx.lineTo(w - r, 3);
  ctx.quadraticCurveTo(w - 3, 3, w - 3, r);
  ctx.lineTo(w - 3, bh - r);
  ctx.quadraticCurveTo(w - 3, bh, w - r, bh);
  ctx.lineTo(mid + 16, bh);
  ctx.lineTo(mid, bh + tail - 4);
  ctx.lineTo(mid - 16, bh);
  ctx.lineTo(r, bh);
  ctx.quadraticCurveTo(3, bh, 3, bh - r);
  ctx.lineTo(3, r);
  ctx.quadraticCurveTo(3, 3, r, 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.font = `bold ${font}px Georgia, serif`;
  ctx.fillStyle = '#3a2c1e';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((l, i) => ctx.fillText(l, w / 2, padY + font / 2 + i * line + 2));
  tex.needsUpdate = true;
}

// Up close the writing is far bigger than it need be and runs off the screen, so
// hold it to a size that reads well, and to what fits. On a phone held sideways it
// also has to stay clear of the map in the corner. Somebody near the edge of the
// view has their bubble slid back into it, with its tail still over their head.
const bubbleAt = new THREE.Vector3();
function fitBubble(spr) {
  const { width, height } = spr.material.map.image, w = width * BUBBLE.size, h = height * BUBBLE.size;
  const room = document.body.classList.contains('touch') && innerWidth > innerHeight ? 1 - 260 / innerWidth : 0.94;
  const v = bubbleAt.copy(spr.position).applyMatrix4(spr.parent.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
  const up = Math.max(0.5, -v.z) * Math.tan(camera.fov * Math.PI / 360), across = up * camera.aspect;   // half the view, out where they stand
  const letters = Math.min(44, Math.max(17, innerHeight * 0.042));       // tall, in pixels
  const k = Math.min(1, 2 * across * room / w, letters / innerHeight * 2 * up / (BUBBLE.font * BUBBLE.size));
  spr.scale.set(w * k, h * k, 1);
  const half = w * k / 2, edge = across * 0.98 - half, off = v.x > edge ? v.x - edge : v.x < -edge ? v.x + edge : 0;
  const at = v.z > -0.5 ? 0.5 : 0.5 + Math.max(-0.42, Math.min(0.42, off / (w * k)));
  spr.center.x = at;
  if (Math.abs(at - spr.userData.tail) > 0.04) drawBubble(spr, at);
}

function buildNPC(x, z, rotY, phrase, shirtColor, opts = {}) {
  const { hairColor, radius = 2.5, look } = opts;       // look: see makePerson in people.js
  const person = makeVillager(shirtColor, hairColor, look);
  const g = person.group;

  const bubble = makeBubble(phrase);
  bubble.position.y = 2.35;
  g.add(bubble);

  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  scene.add(g);

  const npc = {
    group: g, bubble, legs: person.legs, arms: person.arms,
    lift: Math.max(0, person.top - 1.94),       // a tall hat pushes the speech bubble up
    stride: person.stride, carries: person.carries,
    homeRot: rotY, home: { x, z }, radius,
    target: null, waitT: Math.random() * 3,
    walkPhase: Math.random() * 10, walkAmt: 0,
    bobPhase: Math.random() * Math.PI * 2,
    marker: null,
  };
  npcs.push(npc);
  return npc;
}

// Villagers by doorways, around the plaza, and along the lanes
buildNPC(-12.4, -10.6, Math.PI,       "Lovely morning, isn't it?",     0xa83c3c);
buildNPC( 16.0, -10.4, Math.PI,       "Fresh bread, just baked!",      0xd9a03c, { look: { wear: 'apron', hat: 'chef', tache: true, hold: 'loaf' } });
buildNPC(-12.4,  12.6,  0,            "Have you seen my cat?",         0x3c78a8, { look: { wear: 'dress', style: 'bun', hair: 0x8a8078 } });
buildNPC( 16.6,  12.1,  0,            "Welcome, traveler!",            0x5c9c4a);
buildNPC(  2.8,   2.8, -Math.PI*0.75, "The well water is sweet.",      0x8a5ca8, { hairColor: 0x6a5a3a, look: { wear: 'dress', style: 'braid', hold: 'basket' } });
buildNPC( -6,   -20,    Math.PI*0.2,  "Mind the fences!",              0x4a8a8a, { look: { wear: 'dungarees', hat: 'straw', tache: true } });
buildNPC( 20,     2,   -Math.PI/2,    "I hear the hills are lovely.",  0xa8703c, { hairColor: 0x8a2a1a, radius: 4, look: { wear: 'shirt', beard: true } });
buildNPC(-20,     3,    Math.PI/2,    "Stay awhile, stranger.",        0x707c8c, { hairColor: 0xd9c090, radius: 4, look: { wear: 'shirt', tache: true } });
buildNPC( -9.2, -33.5,  Math.PI/2,    "Not many visitors out here.",   0x9c4a6a);
buildNPC( -9.0,  36.5,  Math.PI/2,    "Watch the lamp posts at dusk.", 0x3c5ca8, { hairColor: 0x2a2a2a });
buildNPC( 14.2,  13.8,  Math.PI/2,    "Make yourself at home.",        0x6a8a3c, { radius: 0 });
buildNPC(  2.4, -55,   -Math.PI*0.3,  "The kids love the new house!",  0xd97a3c, { radius: 3 });
// Market-square folk and new-quarter residents (indices 12–19)
buildNPC( 54.4,  7.9,  Math.PI,      "Everything's fresh today!",       0x3c8a5c, { look: { wear: 'apron', skin: 0xa86c44, hold: 'basket' } });
buildNPC( 44.8, -7.8,  0,            "Walk-ins welcome!",               0xd95c8a, { look: { wear: 'dress', style: 'bob', skin: 0xf0c8a4, hair: 0xa8522a } });
buildNPC( 56.6, -7.2,  0,            "Coldest ale in the valley!",      0x8a4a2a, { radius: 1.2, look: { wear: 'apron', beard: true, hair: 0x8a4a22 } }); // clear of the tavern doorway
buildNPC( 46.2,  7.9, -Math.PI/2,    "Mind the sparks!",                0x555560, { hairColor: 0x1a1a1a, radius: 0.7, look: { wear: 'dungarees', style: 'bald', beard: true, skin: 0xc68a5c, pants: 0x4a3626 } }); // clear of the smithy doorway, and of the tree
buildNPC( 58.7,  7.5,  Math.PI/2,    "Try my honey cakes!",             0xe8d8c0, { hairColor: 0x8a5a2a, look: { wear: 'apron', hat: 'chef', style: 'bob', lashes: true } });
buildNPC( 52,    2,    Math.PI,      "Market day is the best day.",     0xa8a83c, { radius: 5, look: { wear: 'dress', style: 'long', skin: 0x8a5a38, hair: 0x1a1210 } });
buildNPC(-46,   -7.6,  Math.PI,      "Quiet out west, isn't it?",       0x6a7a9c);
buildNPC( 10.5,  46,   0,            "The flowers up north are lovely.", 0xc87ab0, { radius: 3 });

// Twenty more villagers: a livelier village, and people out along the new
// avenue and around the sports park.
buildNPC(-34,   -17,   Math.PI/2,    "Grand day for a walk.",            0x4a6a9c, { radius: 4 });
buildNPC(-18,   -40,   0,            "I lost a glove out here somewhere.", 0xb06a3c, { radius: 3 });
buildNPC( 24,   -34,  -Math.PI/2,    "That maze has beaten me twice.",   0x7a9c4a, { radius: 2 });
buildNPC(-58,    22,   Math.PI/2,    "The west lane needs resurfacing.", 0x9c5a7a, { radius: 3 });
buildNPC( 30,    44,  -Math.PI*0.4,  "Careful on that hill, it sheds rocks.", 0x5a8a9c, { radius: 3 });
buildNPC(-24,    58,   Math.PI,      "Best hedges in the county, mine.", 0x8a8a4a, { radius: 2, look: { wear: 'dungarees', hat: 'straw', beard: true, hair: 0xd8d4cc, pants: 0x5b5140, hold: 'rake' } });
buildNPC( 62,   -26,   Math.PI/2,    "Bus is late again.",               0xa84a4a, { radius: 2 });
buildNPC( 68,    30,  -Math.PI/2,    "Off to the market, are you?",      0x4a9c7a, { radius: 4 });
buildNPC( 96,     6,  -Math.PI/2,    "The park's just up the road.",     0xc8a04a, { radius: 3 });
buildNPC(104,   -10,   0,            "Lovely spot they built out here.", 0x6a5a9c, { radius: 3 });
buildNPC(128,     8,   Math.PI,      "I walk the avenue every morning.", 0x3c8a8a, { radius: 5 });
buildNPC(144,   -10,   0,            "Mind the buses along here.",       0xb0704a, { radius: 3 });
buildNPC(158,    10,   Math.PI,      "My lad plays on the pitch there.", 0x9c4a8a, { radius: 3 });
buildNPC(176,    -8,   0,            "Pool's warmer than the lake!",     0x4a7ac8, { radius: 3 });
buildNPC(186,    18,   Math.PI,      "Two courts and I still cannot serve.", 0x8ac84a, { radius: 3 });
buildNPC(140,    54,  -Math.PI/2,    "Race you to the far end?",         0xc85a5a, { radius: 5 });
buildNPC(140,   -54,   Math.PI/2,    "Watch out for loose horses.",      0x5ac8a0, { radius: 4 });
buildNPC(122,    68,   Math.PI,      "Twelve holes and I have lost six balls.", 0xa0a0c8, { radius: 4 });
buildNPC(206,   -64,   Math.PI/2,    "Good rowing weather.",             0x7ac8c8, { radius: 3 });
buildNPC(112,  -104,   0,            "The old racecourse still draws a crowd.", 0xc8b07a, { radius: 4 });

// Ten sports-park folk, each with something they need doing.
const spN = {};
spN.groom      = buildNPC(110, -30.5, 0,          "The stalls want mucking out. (E)", 0x8a6a4a, { radius: 0, look: { wear: 'dungarees', hat: 'straw', skin: 0xa86c44, hold: 'rake' } });
spN.jockey     = buildNPC(120, -68,  Math.PI,     "Fancy a turn round the course? (E)", 0xd94848, { radius: 2, look: { wear: 'shirt', hat: 'cap', hatColor: 0xf2f2f0, pants: 0xe8e2d0 } });
spN.groundsman = buildNPC(180,  18,  Math.PI,     "Pitch wants marking out. (E)",     0x4a8a4a, { radius: 2, look: { wear: 'dungarees', hat: 'cap', hatColor: 0x3f6a3c, tache: true } });
spN.trackRef   = buildNPC(118,  16,  Math.PI,     "Need a hand with the blocks. (E)", 0xa8a8c8, { radius: 2 });
spN.coach      = buildNPC(167.2, -26.2,  -Math.PI/2,  "Someone has lost their goggles. (E)", 0x2f9ec4, { radius: 0 });
spN.archer     = buildNPC(160, -46,  -Math.PI/2,  "Arrows all over the field. (E)",   0x6a8a3c, { radius: 2 });
spN.pro        = buildNPC(102,  74,  -Math.PI/2,  "Balls in the rough again. (E)",    0xe8e2d0, { radius: 2 });
spN.cox        = buildNPC(207, -75,  -Math.PI/2,  "We are an oar short. (E)",         0x3c5ca8, { radius: 2 });
spN.tennis     = buildNPC(182,  84,  -Math.PI/2,  "Could you run this over? (E)",     0xb0653c, { radius: 2 });
spN.cafe       = buildNPC(158,  20,  Math.PI,     "Refreshments for the coach? (E)",  0xd9a03c, { radius: 2, look: { wear: 'dress', style: 'ponytail', skin: 0xe0ac7e, hair: 0x6a4a2a } });

// Six restaurant-district owners and chefs, round the new north-east courtyard.
// Each keeps to one side of their door, clear of the tables, stalls and statues.
const rdN = {};
rdN.italian = buildNPC(37.9, 55.7, Math.PI,     "Table for one? (E)",                0x3c8a48, { radius: 0.9, look: { wear: 'apron', hat: 'chef', tache: true, hair: 0x1e1612 } });
rdN.sushi   = buildNPC(61.9, 56.4, Math.PI,     "Freshest catch in the valley. (E)", 0x2a2a2e, { radius: 0.9, look: { wear: 'apron', hat: 'cap', hatColor: 0xf6eedc, skin: 0xf0c8a4, hair: 0x1a1210 } });
rdN.chinese = buildNPC(41.6, 52,   Math.PI / 2, "Lucky day for dumplings! (E)",      0xb03028, { radius: 0.9, look: { wear: 'apron', hat: 'chef', style: 'bob', lashes: true, skin: 0xf0c8a4, hair: 0x1a1210 } });
rdN.indian  = buildNPC(54.4, 48,   -Math.PI / 2, "Careful, that curry has a kick. (E)", 0xd97a3c, { radius: 0.9, look: { wear: 'apron', hat: 'chef', tache: true, skin: 0x9c6640, hair: 0x1a1210 } });
rdN.burger  = buildNPC(34,   44.9, 0,           "Best patty in the valley. (E)",     0x8a4a2a, { radius: 0.9, look: { wear: 'apron', hat: 'cap', hatColor: 0xb03028, skin: 0x744628, hair: 0x1a1210 } });
rdN.fish    = buildNPC(58.1, 43.5, 0,           "Chips wrapped fresh, mind the wind. (E)", 0x3c6ea0, { radius: 0.9, look: { wear: 'apron', hat: 'cap', hatColor: 0x3c6ea0, beard: true, hair: 0x9a9a94 } });

// A second cook behind each counter. The rooms themselves are in shops-food.js.
const rdC = {};
function restaurantCook(x, z, rotY, phrase, shirt, opts) {
  const [nx, nz] = houseTransform(x, z, rotY).toWorld(1.0, -1.86);
  return buildNPC(nx, nz, rotY, phrase, shirt, { ...opts, radius: 0 });
}
rdC.italian = restaurantCook(36, 62, Math.PI, "Fresh from the wood oven! (E)", 0xf2f2f0, { hairColor: 0x2a2a2a, look: { wear: 'apron', hat: 'chef', style: 'bob', lashes: true } });   // Trattoria Roma
rdC.sushi = restaurantCook(60, 62, Math.PI, "Omakase today, chef's choice! (E)", 0x2a2a2e, { hairColor: 0x1a1a1a, look: { wear: 'apron', hat: 'chef', skin: 0xf0c8a4 } });   // Sakura Sushi
rdC.chinese = restaurantCook(36, 50, Math.PI / 2, "Wok's hot — sit anywhere! (E)", 0xb03028, { hairColor: 0x1a1a1a, look: { wear: 'apron', hat: 'chef', skin: 0xf0c8a4 } });   // Golden Dragon
rdC.indian = restaurantCook(60, 50, -Math.PI / 2, "Mild, medium, or the fire special? (E)", 0xd97a3c, { hairColor: 0x1a1a1a, look: { wear: 'apron', hat: 'chef', style: 'bob', lashes: true, skin: 0x9c6640 } });   // Taste of Delhi
rdC.burger = restaurantCook(36, 38, 0, "Flipping fresh, hang tight! (E)", 0x8a4a2a, { hairColor: 0x3a2a1a, look: { wear: 'apron', hat: 'chef', skin: 0xc68a5c } });   // Ranch House Burgers
rdC.fish = restaurantCook(60, 38, 0, "Battered to order! (E)", 0x3c6ea0, { hairColor: 0xd9d9d9, look: { wear: 'apron', hat: 'chef', tache: true } });   // The Catch

// Something to say when there is no quest business to do, so that a bubble
// ending in "(E)" always gets an answer. Offered last in nearestInteract.
function smallTalk(n, who, ...lines) {
  n.chat = lines.map(l => `${who}: "${l}"`);
  n.chatNext = 0;
}
smallTalk(rdN.italian, 'Trattoria owner', 'Sit where you like! The best table is whichever one you are at.', 'My nonna wrote the sauce recipe. She also wrote what happens if I change it.');
smallTalk(rdN.sushi,   'Sushi chef',      'Thirty years with this knife. We are only now on speaking terms.', 'Good rice cannot be hurried. Neither can I.');
smallTalk(rdN.chinese, 'Dumpling chef',   'Eighteen pleats to a dumpling. I count them in my sleep.', 'Eat them while they are hot, but mind the first bite!');
smallTalk(rdN.indian,  'Curry chef',      'Start with the mild. Everybody says they need not. Everybody is wrong.', 'If your ears go warm, it is working.');
smallTalk(rdN.burger,  'Burger chef',     'The secret is a hot pan and leaving it well alone.', 'Two hands, lean forward, and never wear a clean shirt.');
smallTalk(rdN.fish,    'Chippy owner',    'Salt first, then vinegar. I will not be argued with.', 'Watch the gulls. One of them knows how to open a door.');
smallTalk(rdC.italian, 'Pizza cook',      'Ninety seconds in the oven, and not a blink longer.', 'Pineapple? Keep your voice down, the owner will hear you.');
smallTalk(rdC.sushi,   'Sushi cook',      "Chef's choice means you find out when I do.", 'Easy on the wasabi. It has made grown farmers cry.');
smallTalk(rdC.chinese, 'Wok cook',        'Stand back a little, this wok has had eyebrows before.', 'Any seat you like! The noodles will find you.');
smallTalk(rdC.indian,  'Curry cook',      'The fire special comes with a jug of water and my apologies.', 'The bread is for the sauce. The second bread is for the rest of the sauce.');
smallTalk(rdC.burger,  'Burger cook',     'Nearly there! You cannot rush a good onion.', 'Extra pickles? A person of taste, at last.');
smallTalk(rdC.fish,    'Fish fryer',      'Hear that crackle? That is supper, that is.', 'I save the crispy bits for anyone who asks nicely.');
// these two send you off to somebody else, and their bubbles never change after it
smallTalk(spN.tennis,  'Tennis coach',    'Watch the ball, not the scoreboard. It is kinder, too.', 'Nobody ever blames the net. Think on that.');
smallTalk(spN.cafe,    'Café owner',      'Kettle is always on. It has not had a day off since spring.', 'Swimmers want cake, footballers want tea, golfers want sympathy.');

// ---------- Quest system ----------
function makeMarker(ch, color) {
  const cv = document.createElement('canvas');
  cv.width = 96; cv.height = 128;
  const cx = cv.getContext('2d');
  cx.font = 'bold 100px Georgia, serif';
  cx.textAlign = 'center';
  cx.textBaseline = 'middle';
  cx.lineWidth = 12;
  cx.strokeStyle = 'rgba(60,40,10,0.9)';
  cx.strokeText(ch, 48, 68);
  cx.fillStyle = color;
  cx.fillText(ch, 48, 68);
  const m = new THREE.Sprite(new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(cv), transparent: true, // depth-tested: hidden by walls
  }));
  m.scale.set(0.45, 0.6, 1);
  return m;
}

function setMarker(n, ch, color) {
  if (n.marker) { n.group.remove(n.marker); n.marker = null; }
  if (ch) {
    n.marker = makeMarker(ch, color);
    n.marker.position.y = n.markerY || 2.95 + n.lift; // markerY: keep indoor markers under the ceiling
    n.group.add(n.marker);
  }
}

function setBubble(n, text) {
  const oldOpacity = n.bubble.material.opacity;
  n.group.remove(n.bubble);
  n.bubble.material.map.dispose();
  n.bubble.material.dispose();
  n.bubble = makeBubble(text);
  n.bubble.material.opacity = oldOpacity;
  n.bubble.position.y = 2.35 + n.lift;
  n.group.add(n.bubble);
}

// Old Maren — stands where the north lane meets the plaza
const maren = buildNPC(3, 8, Math.PI * 0.9, "Could you help me? (E)", 0xc8a028,
                       { hairColor: 0xd9d9d9, radius: 0, look: { wear: 'dress', style: 'bun' } });

// Mum — in the kitchen of the player's teal house; the main story starts with her
const mum = buildNPC(-47.2, -32.2, 0, "Welcome home, love! (E)", 0xb03060,
                     { hairColor: 0x6a4a2a, radius: 0, look: { wear: 'dress', style: 'braid' } });
mum.markerY = 2.4; // ceiling slab starts at 2.87; marker half-height 0.3 + bob 0.1 must fit under it

// npcs built in order: 0 red house1, 1 baker, 2 cat lady, 3 welcomer, 4 well woman,
// 5 fence man, 6 hills man, 7 grey stranger, 8 outskirts, 9 lamp watcher,
// 10 indoors host, 11 big-house parent, 12 grocer, 13 barber, 14 tavernkeeper,
// 15 blacksmith, 16 pastry chef, 17 shopper, 18 west resident, 19 north resident, 20 Maren
const V = npcs;

// Quest states: none → active → ready → done.
// startReady quests (deliveries) skip 'active' — the turn-in is available immediately.
const quests = [
  // ---- Main story: the Founders' Festival (given by Mum, each unlocks the next) ----
  { id: 'homecoming', main: true, giver: mum, title: 'Home Again',
    desc: 'After years away you are finally back. Mum wants you to settle in — go up and see your old room in the loft.',
    statusActive: 'Visit your old room in the loft of your house.',
    statusReady: 'Come back down and tell Mum how it looks.',
    readyToast: 'Your old room — the games are still set up, dust and all.',
    bubbleActive: 'Your room is just as you left it!', bubbleReady: 'All settled in, love? (E)',
    bubbleDone: 'It is so good to have you home.',
    remind: 'Mum: "Up both flights of stairs, dear — all the way to the loft."' },
  { id: 'notice', main: true, requires: 'homecoming', giver: mum, turnin: maren, startReady: true,
    title: 'Word for the Elder',
    desc: "Mum dreams of reviving the Founders' Festival the village gave up years ago. Carry her letter to Old Maren, the elder at the plaza.",
    statusReady: "Deliver Mum's letter to Old Maren at the plaza.",
    hand: 'scroll', handOn: 'active', turninLabel: 'Press E to hand over the letter',
    bubbleActive: 'Maren keeps to the plaza, by the well!',
    bubbleDone: 'A festival again? Then you must find the old lantern...' },
  { id: 'lantern', main: true, requires: 'notice', giver: mum, title: "The Founder's Lantern",
    desc: 'Maren remembers: the festival lantern that once lit the square was lowered into the plaza well for safekeeping the last year it burned. Haul it back up.',
    statusActive: 'Haul the old lantern up from the plaza well.',
    statusReady: 'Carry the lantern home to Mum.',
    hand: 'lantern', handOn: 'ready',
    readyToast: 'You haul up the founder\'s lantern — the glass is cracked.',
    bubbleActive: 'Grandpa helped lower it down, years ago.', bubbleReady: 'Is that... the lantern? (E)',
    bubbleDone: 'Cracked, but nothing a good smith cannot mend.',
    remind: 'Mum: "The well, right in the middle of the plaza."' },
  { id: 'forge', main: true, requires: 'lantern', giver: mum, turnin: V[15], total: 2,
    title: 'Iron for the Smith',
    desc: 'The blacksmith can mend the lantern, but his iron stock is low. Gather two ore rocks from the hill east of the market, then bring him everything.',
    statusActive: 'Collect ore rocks on the hill east of the market',
    statusReady: 'Take the ore and the lantern to the blacksmith.',
    hand: 'lantern', handOn: 'active', turninLabel: 'Press E to give the smith the lantern and ore',
    bubbleActive: 'He will need good iron for the fittings.',
    bubbleDone: 'Mended and gleaming. Now take it to your mother!' },
  { id: 'festival', main: true, requires: 'forge', giver: mum, title: "The Founders' Festival",
    desc: 'The lantern is whole again. Hang it above the plaza well, where it burned in the old days, and tell Mum the festival is on.',
    statusActive: 'Hang the lantern at the plaza well.',
    statusReady: 'Tell Mum the lantern is up.',
    hand: 'lantern', handOn: 'active',
    bubbleActive: 'Hang it high, love!', bubbleReady: 'Is it really up? (E)',
    bubbleDone: 'Tonight the whole village celebrates — thanks to you.',
    onDone: startFestival },
  { id: 'invites', main: true, requires: 'festival', giver: mum, total: 4, title: 'Spread the Word',
    desc: "The festival has a date! Hand Mum's invitations to the grocer at the market, the tavernkeeper, the family in the big south house, and the flower lover up north.",
    statusActive: 'Deliver invitations', statusReady: 'Tell Mum everyone is invited.',
    hand: 'scroll', handOn: 'active',
    bubbleActive: 'Four invitations, four corners of the village!',
    bubbleReady: 'Everyone said yes? (E)', bubbleDone: 'The whole village will come!' },
  { id: 'crates', main: true, requires: 'invites', giver: mum, total: 5, title: 'Deck the Plaza',
    desc: 'The festival decorations were boxed up and scattered years ago. Mum recalls five crates: in your garage, upstairs in the big south house, behind the tavern, at the west bus shelter, and among the market stalls.',
    statusActive: 'Find decoration crates', statusReady: 'Report to Mum that the crates are found.',
    bubbleActive: 'Think like Grandpa — where would HE stash a crate?',
    bubbleReady: 'You found all five?! (E)', bubbleDone: 'Bunting, garlands, the lot!' },
  { id: 'timber', main: true, requires: 'crates', giver: mum, turnin: V[15], total: 6, title: 'Timber for the Stage',
    desc: 'A proper festival needs a stage. Six good logs lie fallen in the woods and fields south-west of the village. Gather them for the blacksmith — he will raise the stage on the plaza.',
    statusActive: 'Gather stage timber in the south-west', statusReady: 'Bring the timber to the blacksmith.',
    bubbleActive: 'Strong, straight logs — no rotten wood!',
    bubbleReady: 'Fine timber, that! (E)', bubbleDone: 'The stage will be up by sundown!',
    onDone: buildStage },
  { id: 'posters', main: true, requires: 'timber', giver: mum, total: 4, title: 'Posters Far and Wide',
    desc: 'Word must reach travellers too. Pin festival posters at two bus shelters on the great ring road, and two more out at the sports park. It is a long way round — the sports car would make quick work of it.',
    statusActive: 'Pin posters at the ring-road and sports-park bus shelters', statusReady: 'Report back to Mum.',
    bubbleActive: 'Take the car, love — it is a long loop!',
    bubbleReady: 'All four shelters? (E)', bubbleDone: 'Travellers will pour in from every road!' },
  { id: 'lamplight', main: true, requires: 'posters', giver: mum, title: 'The Lamplight Order',
    desc: "On opening night the plaza lamps must be lit in the founder's order. A banner by the well shows the colours, first to last — light the four flagged lamps in exactly that order.",
    statusActive: "Light the plaza lamps in the banner's order.", statusReady: 'Tell Mum the lamps are set.',
    readyToast: "All four lamps burn in the founder's order!",
    bubbleActive: 'Match the banner — first to last!',
    bubbleReady: 'The plaza is glowing! (E)', bubbleDone: 'Exactly how Grandpa described it.',
    remind: 'Mum: "The banner hangs at the well. Get the order wrong and the flames go out."' },
  { id: 'maze', main: true, requires: 'lamplight', giver: mum, title: 'The Hedge Maze',
    desc: 'The ceremonial ribbons sit in a chest that was left — in true founder fashion — at the heart of the old hedge maze in the south-east field. Find your way in and out again.',
    statusActive: 'Retrieve the ribbon chest from the heart of the hedge maze.',
    statusReady: 'Bring the ribbon chest to Mum.',
    readyToast: 'You have the ribbon chest! Now, which way was out...',
    bubbleActive: 'I got lost in there for a whole day once!',
    bubbleReady: 'You made it out! (E)', bubbleDone: 'Silk ribbons, good as new.' },
  { id: 'watchfire', main: true, requires: 'maze', giver: mum, title: 'The Watchfire',
    desc: "Folded inside the ribbon chest is the founder's last instruction: on festival eve, light the watchfire on the hill north-west of the village so the neighbouring valleys know to come. Nobody has climbed it in years — the slope sheds boulders the whole way up.",
    statusActive: 'Climb the boulder hill and light the watchfire at the summit.',
    statusReady: 'Tell Mum the watchfire is burning.',
    readyToast: 'The watchfire catches — a column of light over the whole valley!',
    bubbleActive: 'Watch the slope, love — those stones come down fast!',
    bubbleReady: 'I can see it from the doorstep! (E)',
    bubbleDone: 'Every valley for miles knows the festival is on.',
    remind: 'Mum: "North-west, past the last houses. Climb when the stones are not coming — and keep moving."' },
  { id: 'riddle', main: true, requires: 'watchfire', giver: mum, title: "The Founder's Riddle",
    desc: 'Under the ribbons lies a note in the founder\'s hand: "Three keepers hold my words. Ask the baker, the tavernkeeper, and the man who loves the hills — then you will know where I wait."',
    statusActive: 'Gather the three clues, solve the riddle, and search where the founder waits.',
    statusReady: 'Tell Mum what you found.',
    readyToast: "Behind a loose stone: the founder's tin box — inside, a drawing of a statue!",
    bubbleActive: 'Baker, tavernkeeper, hills... and think, love!',
    bubbleReady: 'You solved it?! (E)', bubbleDone: 'A statue... so THAT is what the plinth was for!',
    remind: 'Mum: "Put the three sayings together — they point to one spot."' },
  { id: 'shards', main: true, requires: 'riddle', giver: mum, total: 5, title: 'Shards of the Founder',
    desc: "The drawing shows a statue that once stood at the market plinth — toppled long ago, its five pieces carried off: into the hedge maze, up the eastern hill, to the smith's scrap pile, onto the big house porch, and one is up in your own loft.",
    statusActive: 'Recover statue pieces', statusReady: 'Show Mum the recovered pieces.',
    bubbleActive: 'One was in OUR loft? That old rascal.',
    bubbleReady: 'All five pieces? (E)', bubbleDone: 'To the plinth, then — rebuild him!' },
  { id: 'statue', main: true, requires: 'shards', giver: mum, title: 'Raise the Founder',
    desc: 'All five pieces wait beside the empty plinth at the market square. Rebuild the founder — every piece needs something to rest on, so mind the order you fit them.',
    statusActive: 'Assemble the statue on the market plinth.',
    statusReady: 'Fetch Mum to see the founder standing again.',
    readyToast: 'The founder stands over the market once more!',
    bubbleActive: 'Nothing stands on air — start from the ground.',
    bubbleReady: 'He is UP? Truly? (E)', bubbleDone: 'Just like the old paintings. Beautiful.',
    remind: 'Mum: "Base, then what stands on it, and so on. The lantern goes up last."' },
  { id: 'eve', main: true, requires: 'statue', giver: mum, title: 'Festival Eve',
    desc: "Lamps, ribbons, stage, and the founder watching over it all. Climb the plaza stage and declare the Founders' Festival open!",
    statusActive: 'Declare the festival open from the plaza stage.',
    statusReady: 'Celebrate with Mum!',
    bubbleActive: 'Chin up, voice loud — you have earned this!',
    bubbleReady: 'I can hear the cheering from here! (E)',
    bubbleDone: 'The founder would be proud of you, love.',
    onDone: festivalNight },
  // ---- Side quests ----
  { id: 'water', giver: maren, title: 'A Bucket of Water',
    desc: 'Old Maren is too frail to haul water. Fetch her a bucketful from the plaza well.',
    statusActive: 'Fill the bucket at the village well.', statusReady: 'Bring the water back to Old Maren.',
    hand: 'bucket', handOn: 'active',
    bubbleActive: 'Fill it at the well, dear!', bubbleReady: 'That water looks fresh! (E)',
    bubbleDone: 'Thank you kindly, dear!',
    remind: 'Old Maren: "The well is in the middle of the plaza."' },
  { id: 'apples', giver: V[0], total: 3, title: 'Windfall Apples',
    desc: 'Gather three ripe apples that have fallen beneath the village trees.',
    statusActive: 'Collect fallen apples', statusReady: 'Bring the apples back.',
    bubbleActive: 'The reddest ones fall furthest!', bubbleReady: 'Those look perfect! (E)',
    bubbleDone: 'My pie will be famous!' },
  { id: 'bread', giver: V[1], turnin: V[11], startReady: true, title: 'Special Delivery',
    desc: 'Deliver a fresh loaf to the family in the big new house south of the village.',
    statusReady: 'Deliver the bread to the big house down the south lane.',
    hand: 'bread', handOn: 'active', turninLabel: 'Press E to deliver the bread',
    bubbleActive: 'Still warm — hurry now!', bubbleDone: 'Oh, it smells wonderful!' },
  { id: 'cat', giver: V[2], title: 'The Missing Cat',
    desc: 'Whiskers has wandered off again — last seen by the big trees north-east of the plaza.',
    statusActive: 'Find Whiskers near the north-east trees.', statusReady: 'Carry Whiskers home.',
    readyToast: 'You found Whiskers!',
    bubbleActive: 'Whiskers! Where are you?', bubbleReady: 'Is that her I hear? (E)',
    bubbleDone: 'Whiskers! You naughty thing!',
    onDone: () => { const c = makeCatMesh(-13.3, 13.4); c.rotation.y = 2.2; scene.add(c); } },
  { id: 'greet', giver: V[3], total: 5, title: 'The Welcoming Committee',
    desc: 'The welcomer wants newcomers to know everyone. Say hello to five villagers.',
    statusActive: 'Greet villagers', statusReady: 'Report back to the welcomer.',
    bubbleActive: 'Everyone loves a friendly hello!', bubbleReady: 'Made some friends? (E)',
    bubbleDone: 'You fit right in already!' },
  { id: 'mushrooms', giver: V[4], total: 4, title: 'Mushroom Soup',
    desc: 'Pick four red-cap mushrooms growing at the foot of the trees around the plaza.',
    statusActive: 'Pick red-cap mushrooms', statusReady: 'Bring the mushrooms back.',
    bubbleActive: 'Look under the trees!', bubbleReady: 'Ooh, fine caps! (E)',
    bubbleDone: 'Soup tonight — you must have some!' },
  { id: 'wellcheck', giver: V[5], title: 'Well Worries',
    desc: 'He swears the well rope is fraying. Peer down the well and see for yourself.',
    statusActive: 'Peer into the plaza well.', statusReady: 'Report back about the rope.',
    readyToast: 'The rope does look worn near the pulley...',
    bubbleActive: 'Check the rope, would you?', bubbleReady: 'Well? Was I right? (E)',
    bubbleDone: 'I knew it! Off to fix it, then.' },
  { id: 'letter', giver: V[7], turnin: V[6], startReady: true, title: 'A Letter Across the Square',
    desc: 'Deliver a sealed letter to the gentleman on the east side of the plaza.',
    statusReady: 'Deliver the letter to the man on the east lane.',
    hand: 'letter', handOn: 'active', turninLabel: 'Press E to deliver the letter',
    bubbleActive: 'Handle it gently, friend.', bubbleDone: 'Ah! News from an old friend.' },
  { id: 'firewood', giver: V[8], total: 3, title: 'Firewood for the Hearth',
    desc: 'Gather three fallen logs from the woods south-west of the village.',
    statusActive: 'Gather fallen logs', statusReady: 'Haul the logs back.',
    bubbleActive: 'The good logs are past the trees!', bubbleReady: 'That will burn nicely! (E)',
    bubbleDone: 'Warm nights ahead — thank you!' },
  { id: 'lamps', giver: V[9], total: 4, title: "Lamplighter's Rounds",
    desc: 'One of the plaza lamps has been flickering. Inspect all four lamp posts.',
    statusActive: 'Inspect the plaza lamps', statusReady: 'Report back on the lamps.',
    bubbleActive: 'Check all four, mind you!', bubbleReady: 'All four checked? (E)',
    bubbleDone: 'Splendid. Bright nights ahead!' },
  { id: 'boat', giver: V[11], title: 'The Lost Toy Boat',
    desc: 'The kids lost their toy boat somewhere along the plaza fences.',
    statusActive: 'Find the toy boat by the plaza fences.', statusReady: 'Return the boat to the family.',
    hand: 'boat', handOn: 'ready', readyToast: 'You found the toy boat!',
    bubbleActive: 'They cried all evening about it.', bubbleReady: 'You found it! (E)',
    bubbleDone: 'The kids will be thrilled!' },
  { id: 'groceries', giver: V[12], turnin: maren, startReady: true, title: 'Grocery Run',
    desc: "Old Maren's weekly groceries are packed and waiting. Carry the basket to her at the plaza.",
    statusReady: 'Bring the grocery basket to Old Maren at the plaza.',
    hand: 'basket', handOn: 'active', turninLabel: 'Press E to hand over the groceries',
    bubbleActive: 'Mind the eggs, now!', bubbleDone: 'Ooh, right on time!' },
  { id: 'scissors', giver: V[13], title: 'The Missing Scissors',
    desc: 'The hairdresser set down her good scissors somewhere in the market square.',
    statusActive: 'Search the market square for the scissors.', statusReady: 'Return the scissors.',
    readyToast: 'Found the scissors!',
    bubbleActive: 'I cannot cut a thing without them!', bubbleReady: 'My scissors! (E)',
    bubbleDone: 'Sharp as ever. Bless you!' },
  { id: 'ale', giver: V[14], turnin: V[15], startReady: true, title: 'Ale for the Smith',
    desc: 'The blacksmith works up a terrible thirst. Carry a mug of ale over before it goes flat.',
    statusReady: 'Carry the mug of ale to the blacksmith.',
    hand: 'mug', handOn: 'active', turninLabel: 'Press E to hand over the ale',
    bubbleActive: "Don't spill a drop!", bubbleDone: 'Ahh. Tell him it hit the spot.' },
  { id: 'ore', giver: V[15], total: 3, title: 'Iron from the Hills',
    desc: 'Ore rocks lie scattered on the slopes east of the market square.',
    statusActive: 'Collect iron ore east of the market', statusReady: 'Haul the ore back to the smith.',
    bubbleActive: 'The grey rocks past the trees!', bubbleReady: 'Good haul! (E)',
    bubbleDone: 'This will forge fine horseshoes.' },
  { id: 'pastry', giver: V[16], turnin: V[3], startReady: true, title: 'Cake Taste-Test',
    desc: 'The pastry chef wants an honest opinion. Take this cake to the welcomer near the plaza.',
    statusReady: 'Deliver the cake to the welcomer at the plaza.',
    hand: 'cake', handOn: 'active', turninLabel: 'Press E to offer the cake',
    bubbleActive: 'No nibbling on the way!', bubbleDone: 'Mmm! Tell the chef: perfection.' },
  { id: 'purse', giver: V[17], title: 'The Lost Purse',
    desc: 'She set her coin purse down somewhere in the market square and now it is gone.',
    statusActive: 'Find the coin purse in the market square.', statusReady: 'Return the purse.',
    readyToast: 'You found the coin purse!',
    bubbleActive: 'All my savings were in it!', bubbleReady: 'You found it?! (E)',
    bubbleDone: 'Every coin still there. Thank you!' },
  { id: 'weeds', giver: V[18], total: 4, title: 'Garden Weeds',
    desc: 'Weeds are overrunning the gardens of the western houses. Pull four of them.',
    statusActive: 'Pull weeds around the west quarter', statusReady: 'Report back to the resident.',
    bubbleActive: 'The scraggly green tufts — pull them!', bubbleReady: 'Garden saved? (E)',
    bubbleDone: 'My roses can breathe again!' },
  { id: 'flowers', giver: V[19], total: 5, title: 'A Fresh Bouquet',
    desc: 'Pick five wildflowers growing around the northern houses.',
    statusActive: 'Pick wildflowers in the north quarter', statusReady: 'Bring back the bouquet.',
    hand: 'flowers', handOn: 'active',
    bubbleActive: 'The prettiest ones hide near the fences!', bubbleReady: 'Oh, how lovely! (E)',
    bubbleDone: 'They will brighten my whole kitchen!' },
  { id: 'view', giver: V[6], title: 'The Best View',
    desc: 'He insists the stone cairn on the hill east of the market has the best view in the valley.',
    statusActive: 'Visit the cairn on the eastern hill.', statusReady: 'Tell him about the view.',
    readyToast: 'What a view of the valley!',
    bubbleActive: 'Past the market, keep walking east!', bubbleReady: 'Told you so, eh? (E)',
    bubbleDone: 'Best view in the valley. Told you!' },

  // ---- Side quests in the restaurant district (north-west courtyard) ----
  { id: 'dough', giver: rdN.italian, total: 3, title: 'Windfall Tomatoes',
    desc: 'The trattoria is out of tomatoes for tonight\'s sauce. Gather three ripe ones from round the courtyard.',
    statusActive: 'Collect tomatoes round the courtyard', statusReady: 'Bring the tomatoes back.',
    bubbleActive: 'Red and firm, mind — nothing bruised!', bubbleReady: 'Bellissimo! (E)',
    bubbleDone: 'Now THAT is a proper sauce!' },
  { id: 'fortune', giver: rdN.chinese, title: 'The Missing Fortune Cookies',
    desc: 'A whole tin of fortune cookies has gone missing from the Golden Dragon kitchen — it must be round here somewhere.',
    statusActive: 'Search the courtyard for the cookie tin.', statusReady: 'Return the tin.',
    readyToast: 'You found the fortune cookie tin!',
    bubbleActive: 'Not one order can go out without them!', bubbleReady: 'You found it?! (E)',
    bubbleDone: 'Your fortune: much thanks is coming your way.' },
  { id: 'spices', giver: rdN.indian, total: 4, title: 'Spice Run',
    desc: 'Four jars of spice fell off the delivery cart somewhere around the district. Track them down.',
    statusActive: 'Collect spice jars round the district', statusReady: 'Bring the jars back.',
    bubbleActive: 'Cardamom, cumin, turmeric, chilli — all four!', bubbleReady: 'All present? (E)',
    bubbleDone: 'Now the kitchen smells like it should.' },
  { id: 'chipwrap', giver: rdN.fish, total: 5, title: 'Chip Shop Rush',
    desc: 'A gust off the courtyard sent five newspaper chip-wraps tumbling across the district. Round them up before they blow further.',
    statusActive: 'Collect the stray chip wraps', statusReady: 'Bring the wraps back to the chippy.',
    bubbleActive: 'Wind took them everywhere, mind!', bubbleReady: 'All five? Nice work! (E)',
    bubbleDone: 'Saved me a trip to the shops for more paper!' },
  { id: 'sushidelivery', giver: rdN.sushi, turnin: rdN.burger, startReady: true, title: 'Sushi for the Staff Party',
    desc: 'The sushi chef made up a platter for the Ranch House staff party. Carry it over before the rice goes warm.',
    statusReady: 'Deliver the sushi platter to the burger joint.',
    hand: 'sushi', handOn: 'active', turninLabel: 'Press E to hand over the platter',
    bubbleActive: 'Keep it level, now!', bubbleDone: 'The whole kitchen is fighting over the last piece!' },

  // ---- Side quests out at the sports park ----
  { id: 'muckout', giver: spN.groom, total: 4, title: 'Muck Out the Stalls',
    desc: 'The groom has ten horses to feed and no time. Four feed buckets are scattered around the stable yard.',
    statusActive: 'Gather feed buckets at the stables', statusReady: 'Take the buckets back to the groom.',
    bubbleActive: 'Four of them, somewhere round the yard!', bubbleReady: 'You found them all? (E)',
    bubbleDone: 'The horses thank you, and so do I.' },
  { id: 'gallops', giver: spN.jockey, total: 3, title: 'Round the Gallops',
    desc: 'The jockey wants the racecourse walked before the meeting — check the three furlong markers on the turf.',
    statusActive: 'Check the furlong markers', statusReady: 'Report the going to the jockey.',
    bubbleActive: 'All three markers, mind!', bubbleReady: 'How was the going? (E)',
    bubbleDone: 'Good to firm. Perfect.' },
  { id: 'pitchmark', giver: spN.groundsman, total: 4, title: 'Mark the Corners',
    desc: 'The groundsman needs corner flags planted at all four corners of the football pitch before kick-off.',
    statusActive: 'Plant the corner flags', statusReady: 'Tell the groundsman the pitch is ready.',
    bubbleActive: 'One in each corner, nice and straight!', bubbleReady: 'All four in? (E)',
    bubbleDone: 'Now that is a proper pitch.' },
  { id: 'blocks', giver: spN.trackRef, total: 4, title: 'Set the Blocks',
    desc: 'Starting blocks need laying in the four outside lanes before the sprint heats.',
    statusActive: 'Set starting blocks on the track', statusReady: 'Tell the official the heats can start.',
    bubbleActive: 'Four lanes, four sets of blocks!', bubbleReady: 'Ready to race? (E)',
    bubbleDone: 'On your marks!' },
  { id: 'goggles', giver: spN.coach, total: 3, title: 'Lost Goggles',
    desc: 'Three pairs of goggles went missing around the pool hall. The swimming coach would like them back.',
    statusActive: 'Find the missing goggles', statusReady: 'Return the goggles to the coach.',
    bubbleActive: 'Try the deck and the benches!', bubbleReady: 'All three? Wonderful! (E)',
    bubbleDone: 'The squad can see where they are going again.' },
  { id: 'strays', giver: spN.archer, total: 5, title: 'Stray Arrows',
    desc: 'Yesterday\'s beginners scattered arrows the length of the archery field. Gather five.',
    statusActive: 'Collect stray arrows', statusReady: 'Hand the arrows to the instructor.',
    bubbleActive: 'Behind the butts, mostly!', bubbleReady: 'Five of them? Good eye. (E)',
    bubbleDone: 'That is the quiver full again.' },
  { id: 'rough', giver: spN.pro, total: 4, title: 'Balls in the Rough',
    desc: 'The golf pro loses a dozen balls a week. Four are lying in the rough around the links.',
    statusActive: 'Collect golf balls from the rough', statusReady: 'Return the balls to the pro.',
    bubbleActive: 'Look near the bunkers!', bubbleReady: 'Four back already? (E)',
    bubbleDone: 'That is this week\'s lessons saved.' },
  { id: 'oars', giver: spN.cox, total: 3, title: 'An Oar Short',
    desc: 'The crew cannot go out: three oars are missing from the boathouse, left along the lake bank.',
    statusActive: 'Find the missing oars', statusReady: 'Carry the oars back to the cox.',
    bubbleActive: 'Along the banks, I should think!', bubbleReady: 'All three? We can row! (E)',
    bubbleDone: 'The eight can go out after all.' },
  { id: 'racket', giver: spN.tennis, turnin: spN.groundsman, startReady: true, title: 'A Racket for the Groundsman',
    desc: 'The tennis coach restrung a racket for the groundsman. Run it over to the football pitch.',
    statusReady: 'Take the racket to the groundsman by the pitch.',
    hand: 'spareRacket', handOn: 'active', turninLabel: 'Press E to hand over the racket',
    bubbleActive: 'He is over by the pitch.', bubbleDone: 'Much obliged!' },
  { id: 'refresh', giver: spN.cafe, turnin: spN.coach, startReady: true, title: 'Refreshments Round',
    desc: 'The park café has a tray ready for the swimming coach, who has not eaten since dawn.',
    statusReady: 'Take the refreshments to the pool.',
    hand: 'tray', handOn: 'active', turninLabel: 'Press E to hand over the refreshments',
    bubbleActive: 'Straight to the pool, before it goes cold!',
    bubbleDone: 'Just what I needed. Thank you!' },
];
for (const q of quests) { q.state = 'none'; q.progress = 0; q.stage = 0; if (!q.turnin) q.turnin = q.giver; if (!q.total) q.total = 1; }
const questById = id => quests.find(q => q.id === id);

// ---- Multi-stage quests ----
// A quest with `stages` works through them one at a time: `q.stage` is the step
// that is live and `q.progress` is how far through that step you are. Points,
// puzzles and race results all feed the same counter through stageHit, so a
// step can be "find four of these" or "run it in under nine seconds" alike.
// Only the last step turns the quest in.
function questStage(q) { return q.stages ? q.stages[q.stage] : null; }
function stageNeed(st) { return (st && st.n) || 1; }
function stageHit(q, label) {
  if (!q || q.state !== 'active' || !q.stages) return;
  const st = questStage(q);
  if (!st) return;
  q.progress++;
  if (q.progress < stageNeed(st)) {
    toast(`${label || st.text} (${q.progress}/${stageNeed(st)})`);
    renderQuests();
    spSave();
    return;
  }
  q.stage++;
  q.progress = 0;
  if (q.stage >= q.stages.length) { setReady(q); return; }
  toast(`Step ${q.stage + 1} of ${q.stages.length}: ${q.stages[q.stage].text}`);
  renderQuests();
  spSave();
}
// A point belongs to one step of its quest, and is inert until that step is live.
function pointLive(p, q) {
  return p.stage === undefined || !q.stages || p.stage === q.stage;
}
// a quest can be offered once its prerequisite in the story chain is done
const questAvailable = q => q.state === 'none' && (!q.requires || questById(q.requires).state === 'done');

// ---- World quest items ----
const points = []; // { questId, x, z, r, label, thing, mesh?, fn? }
function addPoint(questId, x, z, r, label, thing, mesh, fn, y = 0) {
  if (mesh) { mesh.position.set(x, y, z); scene.add(mesh); }
  const p = { questId, x, z, r, label, thing, mesh, fn, taken: false };
  points.push(p);
  return p;
}

// Whiskers: ginger tabby with a white bib, stripes and a curled tail
function makeCatMesh(x, z) {
  const c = new THREE.Group();
  const fur = lambert(0xdd8a3e), stripe = lambert(0xa85a20), bib = lambert(0xf6ead8), pink = lambert(0xe89a94);
  const ball = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const o = addPart(c, new THREE.SphereGeometry(r, 12, 9), m, x, y, z);
    o.scale.set(sx, sy, sz);
    return o;
  };
  ball(0.13, fur, -0.04, 0.23, 0, 1.6, 0.92, 0.85);
  ball(0.115, fur, -0.15, 0.225, 0, 1, 1.02, 0.95);
  ball(0.095, bib, 0.12, 0.215, 0, 0.8, 1.05, 0.8);
  for (const [lx, m2] of [[0.1, bib], [-0.17, fur]]) for (const side of [-1, 1]) {
    addPart(c, new THREE.CylinderGeometry(0.032, 0.028, 0.18, 8), fur, lx, 0.1, side * 0.065);
    ball(0.036, m2 === bib ? bib : fur, lx + 0.018, 0.022, side * 0.065, 1.3, 0.62, 1);
  }
  // head
  ball(0.115, fur, 0.21, 0.37, 0, 0.95, 0.92, 1.05);
  for (const side of [-1, 1]) {
    addPart(c, new THREE.ConeGeometry(0.045, 0.09, 4), fur, 0.195, 0.485, side * 0.066, side * 0.2, Math.PI / 4, 0);
    addPart(c, new THREE.ConeGeometry(0.025, 0.055, 4), pink, 0.213, 0.477, side * 0.066, side * 0.2, Math.PI / 4, 0);
    ball(0.034, bib, 0.305, 0.338, side * 0.026, 0.8, 0.75, 1);
    ball(0.024, lambert(0x9ccc4a), 0.297, 0.392, side * 0.05, 0.6, 1, 0.9);
    ball(0.013, mat.dark, 0.31, 0.392, side * 0.051, 0.5, 1.4, 0.6);
    for (const tilt of [-0.12, 0.12])
      addPart(c, new THREE.BoxGeometry(0.004, 0.004, 0.11), mat.white, 0.312, 0.34 + tilt * 0.1, side * 0.09, side * tilt, 0, 0);
  }
  ball(0.015, pink, 0.332, 0.358, 0, 0.8, 0.7, 1.1);
  // stripes over the back and brow
  for (const sx of [-0.19, -0.1, -0.01])
    addPart(c, new THREE.TorusGeometry(0.106, 0.014, 5, 12, Math.PI), stripe, sx, 0.236, 0, 0, Math.PI / 2, 0).scale.y = 1.08;
  for (const sz of [-0.03, 0, 0.03]) addPart(c, new THREE.BoxGeometry(0.05, 0.012, 0.011), stripe, 0.247, 0.466, sz, 0, 0, -0.5);
  // tail, rising and curling over
  let tx = -0.24, ty = 0.26;
  for (let i = 0; i < 9; i++) {
    const a = 2.7 - i * 0.24;
    ball(0.034 - i * 0.0014, i === 8 ? bib : i % 3 === 1 ? stripe : fur, tx, ty, 0);
    tx += Math.cos(a) * 0.042; ty += Math.sin(a) * 0.042;
  }
  c.position.set(x, 0, z);
  return newLook(c, 'cat');
}
// Add one shape to a prop
function addPart(g, geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(geo, material);
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  o.castShadow = true;
  g.add(o);
  return o;
}
const lambert = color => new THREE.MeshLambertMaterial({ color });
// Red apple with a green blush, stem and leaf
function makeAppleMesh() {
  const g = new THREE.Group();
  const skin = lambert(0xc8242c);
  addPart(g, new THREE.SphereGeometry(0.09, 12, 9), skin, 0, 0.1, 0);
  addPart(g, new THREE.SphereGeometry(0.066, 10, 8), skin, 0, 0.066, 0);
  addPart(g, new THREE.SphereGeometry(0.07, 10, 8), lambert(0xa8bc3c), 0.026, 0.112, 0.014);
  addPart(g, new THREE.CylinderGeometry(0.009, 0.012, 0.08, 5), mat.woodD, 0, 0.215, 0, 0, 0, -0.25);
  addPart(g, new THREE.SphereGeometry(0.04, 8, 5), mat.leaf2, 0.05, 0.222, 0, 0, 0, 0.35).scale.set(1, 0.2, 0.5);
  return newLook(g, 'apple');
}
function makeMushroomMesh(capColor = 0xc03028, s = 1, spots = false) {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.13, 7), mat.white);
  stem.position.y = 0.065; g.add(stem);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2),
                             new THREE.MeshLambertMaterial({ color: capColor }));
  cap.position.y = 0.11; cap.scale.y = 0.8; cap.castShadow = true; g.add(cap);
  if (spots) // pale flecks dotted around the dome, so the cap reads as a mushroom from a distance
    for (const [a, t, r] of [[0.4, 0.5, 0.028], [2.1, 0.75, 0.022], [3.6, 0.45, 0.026], [5.0, 0.85, 0.02]]) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(r, 6, 5),
                                 new THREE.MeshLambertMaterial({ color: 0xf2e6f6 }));
      dot.position.set(Math.cos(a) * 0.1 * Math.sin(t), 0.11 + Math.cos(t) * 0.08,
                       Math.sin(a) * 0.1 * Math.sin(t));
      g.add(dot);
    }
  g.scale.setScalar(s);
  return newLook(g, spots ? 'toadstool' : 'mushroom');
}
function makeLogMesh() {
  const l = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.6, 8), mat.wood);
  l.rotation.z = Math.PI / 2;
    l.position.y = 0.09;
  l.castShadow = true;
  const g = new THREE.Group(); g.add(l);
  g.rotation.y = Math.random() * Math.PI;
  return newLook(g, 'log');
}
// Long trunk for the stage: pale sawn ends and a branch stub
function makeStageLogMesh() {
  const g = new THREE.Group(), log = new THREE.Group();
  const sawn = lambert(0xd8b880), ring = lambert(0xa87c4a);
  addPart(log, new THREE.CylinderGeometry(0.17, 0.2, 1.7, 12), mat.woodD, 0, 0, 0, 0, 0, Math.PI / 2);
  for (const side of [-1, 1]) {
    const r = side < 0 ? 0.15 : 0.18;
    addPart(log, new THREE.CylinderGeometry(r, r, 0.02, 12), sawn, side * 0.85, 0, 0, 0, 0, Math.PI / 2);
    addPart(log, new THREE.TorusGeometry(r * 0.55, 0.012, 5, 14), ring, side * 0.862, 0, 0, 0, Math.PI / 2, 0);
  }
  addPart(log, new THREE.CylinderGeometry(0.045, 0.06, 0.2, 7), mat.woodD, -0.3, 0.2, 0.05, 0.3, 0, 0.35);
  addPart(log, new THREE.CylinderGeometry(0.04, 0.04, 0.02, 7), sawn, -0.336, 0.296, 0.082, 0.3, 0, 0.35);
  log.position.y = 0.19;
  g.rotation.y = Math.random() * Math.PI;
  g.add(log);
  return newLook(g, 'stagelog');
}
// Toy sailing boat: pointed red hull, wooden deck, mainsail and jib
function makeBoatMesh() {
  const g = new THREE.Group();
  const outline = s => {
    const p = new THREE.Shape();
    p.moveTo(-0.17 * s, -0.055 * s);
    p.quadraticCurveTo(0.06 * s, -0.095 * s, 0.21 * s, 0);
    p.quadraticCurveTo(0.06 * s, 0.095 * s, -0.17 * s, 0.055 * s);
    p.closePath();
    return p;
  };
  const layer = (s, depth, m, y) =>
    addPart(g, new THREE.ExtrudeGeometry(outline(s), { depth, bevelEnabled: false, curveSegments: 8 }), m, 0, y, 0, -Math.PI / 2, 0, 0);
  const red = lambert(0xc8323a);
  layer(0.78, 0.035, red, 0);
  layer(0.9, 0.035, red, 0.03);
  layer(1, 0.022, mat.white, 0.065);
  layer(0.88, 0.006, mat.woodL, 0.085);
  addPart(g, new THREE.BoxGeometry(0.075, 0.035, 0.055), mat.woodD, -0.095, 0.105, 0);
  addPart(g, new THREE.CylinderGeometry(0.007, 0.009, 0.33, 6), mat.woodD, 0.02, 0.25, 0);
  addPart(g, new THREE.CylinderGeometry(0.005, 0.005, 0.17, 6), mat.woodD, -0.065, 0.125, 0, 0, 0, Math.PI / 2);
  const cloth = new THREE.MeshLambertMaterial({ color: 0xf6f2e6, side: THREE.DoubleSide });
  const blue = new THREE.MeshLambertMaterial({ color: 0x3c78c8, side: THREE.DoubleSide });
  const sail = (m, pts) => {
    const s = new THREE.Shape();
    pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
    s.closePath();
    addPart(g, new THREE.ShapeGeometry(s), m);
  };
  sail(cloth, [[0.008, 0.135], [-0.145, 0.135], [0.008, 0.4]]);
  sail(blue, [[0.032, 0.125], [0.185, 0.105], [0.032, 0.36]]);
  addPart(g, new THREE.ConeGeometry(0.02, 0.05, 3), red, -0.005, 0.412, 0, 0, 0, Math.PI / 2).scale.z = 0.2;
  return newLook(g, 'boat');
}

addPoint('cat', 25.0, 23.1, 2.2, 'Press E to scoop up Whiskers', 'Whiskers', makeCatMesh(0, 0));
addPoint('boat', 10.3, 14.2, 2.2, 'Press E to pick up the toy boat', 'Toy boat', makeBoatMesh());
addPoint('apples', -23.2, 7.8, 2, 'Press E to pick up the apple', 'Apple', makeAppleMesh());
addPoint('apples', 24.6, 8.9, 2, 'Press E to pick up the apple', 'Apple', makeAppleMesh());
addPoint('apples', -21.5, 22.5, 2, 'Press E to pick up the apple', 'Apple', makeAppleMesh());
addPoint('mushrooms', -21.2, -5.3, 2, 'Press E to pick the mushroom', 'Mushroom', makeMushroomMesh());
addPoint('mushrooms', 22.7, -6.2, 2, 'Press E to pick the mushroom', 'Mushroom', makeMushroomMesh());
addPoint('mushrooms', -7.6, -23.1, 2, 'Press E to pick the mushroom', 'Mushroom', makeMushroomMesh());
addPoint('mushrooms', 7.6, 21.4, 2, 'Press E to pick the mushroom', 'Mushroom', makeMushroomMesh());
addPoint('firewood', -18.5, -38.5, 2, 'Press E to gather the log', 'Log', makeLogMesh());
addPoint('firewood', -28, -33, 2, 'Press E to gather the log', 'Log', makeLogMesh());
addPoint('firewood', -15.5, -44.5, 2, 'Press E to gather the log', 'Log', makeLogMesh());
addPoint('lamps', -8, -8, 2.2, 'Press E to inspect the lamp', 'Lamp inspected', null);
addPoint('lamps',  8, -8, 2.2, 'Press E to inspect the lamp', 'Lamp inspected', null);
addPoint('lamps', -8,  8, 2.2, 'Press E to inspect the lamp', 'Lamp inspected', null);
addPoint('lamps',  8,  8, 2.2, 'Press E to inspect the lamp', 'Lamp inspected', null);
addPoint('water', 0, 0, 3.4, 'Press E to fill the bucket', null, null,
  q => { bucket.userData.water.visible = true; toast('Bucket filled with well water'); setReady(q); });
addPoint('wellcheck', 0, 0, 3.4, 'Press E to peer into the well', 'Rope checked', null);

// Hairdresser's scissors: two pointed blades, a pivot and finger loops
function makeScissorsMesh() {
  const g = new THREE.Group();
  const steel = lambert(0xc4ccd4), grip = lambert(0xc83a4a);
  for (const side of [-1, 1]) {
    const half = new THREE.Group();
    addPart(half, new THREE.BoxGeometry(0.17, 0.012, 0.03), steel, 0.075, 0, 0);
    addPart(half, new THREE.ConeGeometry(0.0212, 0.07, 4), steel, 0.193, 0, 0, 0, 0, -Math.PI / 2).scale.x = 0.4;
    addPart(half, new THREE.BoxGeometry(0.1, 0.014, 0.022), grip, -0.05, 0, 0);
    addPart(half, new THREE.TorusGeometry(0.038, 0.011, 6, 14), grip, -0.13, 0, side * 0.012, Math.PI / 2, 0, 0);
    half.rotation.y = side * 0.32;
    half.position.y = 0.024 + side * 0.007;
    g.add(half);
  }
  addPart(g, new THREE.CylinderGeometry(0.013, 0.013, 0.036, 8), mat.dark, 0, 0.026, 0);
  g.scale.setScalar(1.25);
  return newLook(g, 'scissors');
}
// Clasp purse with a few coins spilled beside it
function makePurseMesh() {
  const g = new THREE.Group();
  const cloth = lambert(0x9a2f4e), brass = lambert(0xe0b63e);
  addPart(g, new THREE.SphereGeometry(0.125, 14, 10), cloth, 0, 0.1, 0).scale.set(1.12, 0.82, 0.72);
  addPart(g, new THREE.CylinderGeometry(0.075, 0.115, 0.06, 14), cloth, 0, 0.175, 0).scale.z = 0.62;
  for (let i = 0; i < 7; i++) {          // gathers below the frame
    const x = (i - 3) * 0.026;
    addPart(g, new THREE.BoxGeometry(0.008, 0.07, 0.012), lambert(0x74203a), x, 0.165, 0.063 - Math.abs(x) * 0.25, -0.35, 0, x * -3);
  }
  addPart(g, new THREE.TorusGeometry(0.085, 0.011, 6, 18, Math.PI), brass, 0, 0.196, 0).scale.y = 0.5;
  addPart(g, new THREE.BoxGeometry(0.19, 0.016, 0.034), brass, 0, 0.197, 0);
  for (const side of [-1, 1]) addPart(g, new THREE.SphereGeometry(0.019, 8, 6), brass, side * 0.013, 0.254, side * 0.008);
  for (const [x, z, y, tilt] of [[0.17, 0.05, 0.006, 0], [0.2, 0.0, 0.006, 0], [0.18, 0.035, 0.018, 0.12], [0.1, 0.13, 0.006, 0], [-0.15, 0.1, 0.006, 0]])
    addPart(g, new THREE.CylinderGeometry(0.032, 0.032, 0.01, 14), brass, x, y, z, tilt, 0, tilt);
  return newLook(g, 'purse');
}
// Iron ore: dark rock with rust-red seams and bright metal
function makeOreMesh() {
  const g = new THREE.Group(), lump = new THREE.Group();
  const rock = lambert(0x4a4248), rust = lambert(0xb4552a), shine = lambert(0xd8dee6);
  addPart(lump, new THREE.IcosahedronGeometry(0.23, 0), rock, 0, 0.17, 0, 0.4, 0.3, 0);
  addPart(lump, new THREE.IcosahedronGeometry(0.14, 0), rock, 0.2, 0.1, 0.08, 1, 0.5, 0);
  for (const [x, y, z, s] of [[0.09, 0.32, 0.1, 0.09], [-0.15, 0.24, 0.1, 0.085], [0.05, 0.15, 0.19, 0.09],
                              [0.27, 0.16, 0.11, 0.07], [-0.08, 0.26, -0.15, 0.09]])
    addPart(lump, new THREE.IcosahedronGeometry(s, 0), rust, x, y, z, x * 9, y * 9, z * 9);
  for (const [x, y, z] of [[-0.02, 0.38, 0.05], [-0.07, 0.24, 0.2], [0.17, 0.25, 0.13], [0.2, 0.14, 0.2], [-0.19, 0.31, 0]])
    addPart(lump, new THREE.OctahedronGeometry(0.036, 0), shine, x, y, z, x * 7, y * 5, 0);
  g.rotation.y = Math.random() * 6;
  g.add(lump);
  return newLook(g, 'ore');
}
// Dandelion: jagged leaves lying flat, two yellow heads and a seed clock
function makeWeedMesh() {
  const g = new THREE.Group();
  const leaf = lambert(0x5c8a2c), stalk = lambert(0x8aa84c), gold = lambert(0xf4c820), fluff = lambert(0xf2f2ec);
  for (let i = 0; i < 8; i++) {
    const blade = new THREE.Group(), len = 0.2 + (i % 3) * 0.035;
    addPart(blade, new THREE.BoxGeometry(len, 0.008, 0.03), leaf, len / 2, 0.02, 0);
    for (let k = 1; k <= 3; k++) for (const side of [-1, 1])
      addPart(blade, new THREE.ConeGeometry(0.02, 0.055, 3), leaf, len * k / 3.4, 0.02, side * 0.025, side * Math.PI / 2, 0, 0).scale.x = 0.9;
    addPart(blade, new THREE.ConeGeometry(0.026, 0.07, 3), leaf, len + 0.02, 0.02, 0, 0, 0, -Math.PI / 2);
    blade.rotation.set(0, i * 0.785, 0.16 + (i % 2) * 0.22);
    g.add(blade);
  }
  for (const [x, z, h] of [[0.05, 0.03, 0.27], [-0.07, 0.04, 0.2]]) {
    addPart(g, new THREE.CylinderGeometry(0.009, 0.011, h, 5), stalk, x, h / 2, z);
    addPart(g, new THREE.SphereGeometry(0.052, 9, 6), gold, x, h, z).scale.y = 0.5;
    addPart(g, new THREE.ConeGeometry(0.03, 0.035, 7), leaf, x, h - 0.028, z, Math.PI, 0, 0);
  }
  addPart(g, new THREE.CylinderGeometry(0.008, 0.01, 0.34, 5), stalk, 0, 0.17, -0.06);
  addPart(g, new THREE.IcosahedronGeometry(0.06, 1), fluff, 0, 0.37, -0.06);
  return newLook(g, 'weed');
}
const petalMats = [0xe873a8, 0xe8d84a, 0x9a6ae8, 0xf0f0f0].map(c => new THREE.MeshLambertMaterial({ color: c }));
// One bloom: a ring of petals round a centre
function addBloom(g, petal, centre, x, y, z, s = 1, tilt = 0.5) {
  const bloom = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    addPart(bloom, new THREE.SphereGeometry(0.045, 7, 5), petal, Math.cos(a) * 0.055, 0, Math.sin(a) * 0.055, 0, -a, 0)
      .scale.set(1, 0.35, 0.62);
  }
  addPart(bloom, new THREE.SphereGeometry(0.03, 7, 5), centre, 0, 0.014, 0).scale.y = 0.7;
  bloom.position.set(x, y, z);
  bloom.rotation.x = tilt;
  bloom.scale.setScalar(s);
  g.add(bloom);
}
const petalYolk = lambert(0xe8a020);
let flowersMade = 0;
function makeFlowerMesh() {
  const g = new THREE.Group();
  addPart(g, new THREE.CylinderGeometry(0.012, 0.016, 0.32, 5), mat.leaf2, 0, 0.16, 0);
  for (const side of [-1, 1])
    addPart(g, new THREE.SphereGeometry(0.06, 7, 5), mat.leaf2, side * 0.05, 0.12, 0, 0, 0, side * 0.6).scale.set(1, 0.18, 0.4);
  addBloom(g, petalMats[flowersMade % petalMats.length], petalYolk, 0, 0.33, 0, 1.2);
  return newLook(g, 'flower', [flowersMade++ % 4]);
}
// Paper-wrapped bouquet in its own colours: a dome of blooms in an open paper
// cone, tied at the waist with the cut stems splaying out below
function makeBouquetMesh(paper, ribbon, petals, centre) {
  const g = new THREE.Group();
  const wrap = new THREE.MeshLambertMaterial({ color: paper, side: THREE.DoubleSide });
  addPart(g, new THREE.CylinderGeometry(0.092, 0.026, 0.17, 14, 1, true), wrap, 0, 0.045, 0);
  addPart(g, new THREE.CylinderGeometry(0.026, 0.04, 0.045, 14, 1, true), wrap, 0, -0.0625, 0);
  addPart(g, new THREE.CylinderGeometry(0.03, 0.03, 0.018, 12), lambert(ribbon), 0, -0.04, 0);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2 + 0.3;
    addPart(g, new THREE.CylinderGeometry(0.005, 0.005, 0.1, 5), mat.leaf2, Math.cos(a) * 0.017, -0.09, Math.sin(a) * 0.017,
      -Math.sin(a) * 0.2, 0, Math.cos(a) * 0.2);
  }
  // greenery filling the mouth of the paper, behind the blooms
  addPart(g, new THREE.SphereGeometry(0.084, 12, 7), mat.leaf2, 0, 0.12, 0).scale.y = 0.5;
  const mats = petals.map(lambert), eye = lambert(centre), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 7; i++) {
    // one on top, six round it, each facing outwards from the dome
    const a = i / 6 * Math.PI * 2 + 0.52, r = i ? 0.078 : 0;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    addBloom(g, mats[i < 5 ? i : i - 4], eye, x, i ? 0.142 : 0.178, z, i ? 0.52 : 0.58);
    g.children[g.children.length - 1].quaternion.setFromUnitVectors(up, new THREE.Vector3(x * 9, 1, z * 9 + 0.25).normalize());
  }
  return g;
}

addPoint('scissors', 48, -5.5, 2, 'Press E to pick up the scissors', 'Scissors', makeScissorsMesh());
addPoint('purse', 56, 4, 2, 'Press E to pick up the purse', 'Purse', makePurseMesh());
addPoint('ore', 70, -16, 2, 'Press E to collect the ore', 'Iron ore', makeOreMesh());
addPoint('ore', 68, 12, 2, 'Press E to collect the ore', 'Iron ore', makeOreMesh());
addPoint('ore', 86, -13, 2, 'Press E to collect the ore', 'Iron ore', makeOreMesh());
addPoint('weeds', -45, -8.5, 2, 'Press E to pull the weed', 'Weed pulled', makeWeedMesh());
addPoint('weeds', -55, -10, 2, 'Press E to pull the weed', 'Weed pulled', makeWeedMesh());
addPoint('weeds', -44, 7, 2, 'Press E to pull the weed', 'Weed pulled', makeWeedMesh());
addPoint('weeds', -56, 8, 2, 'Press E to pull the weed', 'Weed pulled', makeWeedMesh());
addPoint('flowers', -10, 44, 2, 'Press E to pick the flower', 'Flower', makeFlowerMesh());
addPoint('flowers', 11, 45, 2, 'Press E to pick the flower', 'Flower', makeFlowerMesh());
addPoint('flowers', -13, 53, 2, 'Press E to pick the flower', 'Flower', makeFlowerMesh());
addPoint('flowers', 13, 55, 2, 'Press E to pick the flower', 'Flower', makeFlowerMesh());
addPoint('flowers', -8, 62, 2, 'Press E to pick the flower', 'Flower', makeFlowerMesh());

// Cairn viewpoint on the eastern hill (the cairn itself stays after the visit)
{
  const cairn = new THREE.Group();
  for (const [ry, s] of [[0.32, 0.42], [0.72, 0.3], [1.0, 0.2]]) {
    const stone = new THREE.Mesh(new THREE.SphereGeometry(s, 8, 6), mat.stone);
    stone.position.y = ry;
    stone.scale.y = 0.7;
    stone.castShadow = true;
    cairn.add(stone);
  }
  cairn.position.set(96, 0, 15);  // clear of the link road (x 83-89, see sports.js)
  scene.add(cairn);
  addObstacle(96, 15, 0.55, 0.55, 0, 1.3);
}
addPoint('view', 96, 15, 3, 'Press E to take in the view', 'View admired', null);

// ---- Restaurant-district side-quest items ----
// Squat ribbed tomato with a green star on top
function makeTomatoMesh() {
  const g = new THREE.Group();
  const skin = lambert(0xe8502a);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    addPart(g, new THREE.SphereGeometry(0.072, 9, 7), skin, Math.cos(a) * 0.05, 0.068, Math.sin(a) * 0.05).scale.y = 0.92;
  }
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2;
    addPart(g, new THREE.SphereGeometry(0.036, 6, 4), mat.leaf2, Math.cos(a) * 0.038, 0.136, Math.sin(a) * 0.038, 0, -a, 0)
      .scale.set(1, 0.22, 0.38);
  }
  addPart(g, new THREE.CylinderGeometry(0.009, 0.011, 0.045, 5), mat.leaf2, 0, 0.155, 0);
  return newLook(g, 'tomato');
}
function makeCookieTinMesh() {
  const g = new THREE.Group();
  const tin = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.14, 12),
                             new THREE.MeshLambertMaterial({ color: 0xd94848 }));
  tin.position.y = 0.07; tin.castShadow = true; g.add(tin);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.02, 12),
                             new THREE.MeshLambertMaterial({ color: 0xd9b93c }));
  lid.position.y = 0.15; g.add(lid);
  return newLook(g, 'tin');
}
function makeSpiceJarMesh() {
  const g = new THREE.Group(), which = Math.floor(Math.random() * 4);
  const jarColors = [0xc87a1a, 0xd94a2a, 0xd9b93c, 0x8a6a34];
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.14, 10), mat.glassC);
  jar.position.y = 0.08; g.add(jar);
  const spice = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 10),
                               new THREE.MeshLambertMaterial({ color: jarColors[which] }));
  spice.position.y = 0.06; g.add(spice);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 10), mat.steel);
  lid.position.y = 0.165; g.add(lid);
  return newLook(g, 'spice', [which]);
}
// Printed newspaper with headlines, columns and grease spots
const newsprint = (() => {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const c = cv.getContext('2d');
  c.fillStyle = '#ddd8c8'; c.fillRect(0, 0, 256, 256);
  c.fillStyle = '#2c2c2c';
  c.font = 'bold 30px Georgia, serif'; c.textAlign = 'center';
  c.fillText('VILLAGE NEWS', 128, 34);
  c.fillRect(8, 44, 240, 3);
  c.fillText('VILLAGE NEWS', 128, 164);
  c.fillRect(8, 174, 240, 3);
  for (let col = 0; col < 4; col++)
    for (let y = 56; y < 252; y += 8)
      if (y < 134 || y > 182) c.fillRect(10 + col * 61, y, 40 + (y * 7 + col * 13) % 13, 3);
  c.fillStyle = '#8a8a86'; c.fillRect(71, 62, 52, 44); c.fillRect(193, 190, 52, 44);
  c.fillStyle = 'rgba(176, 138, 60, 0.4)';
  for (const [x, y, r] of [[60, 110, 20], [170, 90, 14], [215, 150, 18], [110, 215, 16]]) {
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  }
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, flatShading: true });
})();
// Newspaper chip cone on its side, a few chips left in it
function makeChipWrapMesh() {
  const g = new THREE.Group(), cone = new THREE.Group();
  const paper = new THREE.CylinderGeometry(0.15, 0.02, 0.36, 11, 3, true), p = paper.attributes.position;
  // crumple the paper, keeping the seam closed
  for (let i = 0; i < p.count; i++) {
    const a = i % 12 % 11, k = 1 + Math.sin(a * 2.6 + Math.floor(i / 12) * 1.9) * 0.1;
    p.setXYZ(i, p.getX(i) * k, p.getY(i) + (i < 12 ? Math.sin(a * 1.7) * 0.03 : 0), p.getZ(i) * k);
  }
  paper.computeVertexNormals();
  addPart(cone, paper, newsprint);
  const chip = lambert(0xe8b848), crisp = lambert(0xcf9030);
  for (const [i, x, z, lean] of [[0, -0.05, 0.02, 0.2], [1, 0.03, 0.04, -0.15], [2, 0.05, -0.03, -0.3], [3, -0.02, -0.05, 0.1]])
    addPart(cone, new THREE.BoxGeometry(0.026, 0.17, 0.026), i % 2 ? crisp : chip, x, 0.13 + i * 0.012, z, lean, i, lean);
  cone.rotation.z = -1.35;
  cone.position.y = 0.12;
  g.add(cone);
  addPart(g, new THREE.BoxGeometry(0.15, 0.026, 0.026), chip, 0.29, 0.015, 0.06, 0, 0.7, 0);
  g.rotation.y = Math.random() * Math.PI * 2;
  return newLook(g, 'chips');
}
addPoint('dough', 44, 58, 2, 'Press E to pick up the tomato', 'Tomato', makeTomatoMesh());
addPoint('dough', 52, 46, 2, 'Press E to pick up the tomato', 'Tomato', makeTomatoMesh());
addPoint('dough', 54.6, 61, 2, 'Press E to pick up the tomato', 'Tomato', makeTomatoMesh());
addPoint('fortune', 66, 50, 2, 'Press E to pick up the cookie tin', 'Fortune cookie tin', makeCookieTinMesh());
addPoint('spices', 32, 46, 2, 'Press E to pick up the spice jar', 'Spice jar', makeSpiceJarMesh());
addPoint('spices', 67, 60, 2, 'Press E to pick up the spice jar', 'Spice jar', makeSpiceJarMesh());
addPoint('spices', 42, 64, 2, 'Press E to pick up the spice jar', 'Spice jar', makeSpiceJarMesh());
addPoint('spices', 48, 33, 2, 'Press E to pick up the spice jar', 'Spice jar', makeSpiceJarMesh());
addPoint('chipwrap', 34, 42, 2, 'Press E to pick up the chip wrap', 'Chip wrap', makeChipWrapMesh());
addPoint('chipwrap', 48, 67.8, 2, 'Press E to pick up the chip wrap', 'Chip wrap', makeChipWrapMesh());
addPoint('chipwrap', 67, 46, 2, 'Press E to pick up the chip wrap', 'Chip wrap', makeChipWrapMesh());
addPoint('chipwrap', 48, 28, 2, 'Press E to pick up the chip wrap', 'Chip wrap', makeChipWrapMesh());
addPoint('chipwrap', 37, 34, 2, 'Press E to pick up the chip wrap', 'Chip wrap', makeChipWrapMesh());

// ---- Sports-park side-quest items ----
// Little props scattered round each venue; picking one up ticks its quest along.
function makeBucketProp() {
  const g = new THREE.Group();
  const pail = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.3, 10), mat.steel);
  pail.position.y = 0.15;
  g.add(pail);
  const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 10),
                              new THREE.MeshLambertMaterial({ color: 0xc8a45c }));
  feed.position.y = 0.29;
  g.add(feed);
  for (const y of [0.06, 0.29]) addPart(g, new THREE.TorusGeometry(y < 0.1 ? 0.166 : 0.2, 0.01, 5, 18), mat.steel, 0, y, 0, Math.PI / 2, 0, 0);
  addPart(g, new THREE.TorusGeometry(0.2, 0.009, 5, 16, Math.PI), mat.metal, 0, 0.29, 0, 0.75, 0, 0);
  return newLook(g, 'feed');
}
function makeFlagProp() {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 6), mat.woodL);
  pole.position.y = 0.65;
  g.add(pole);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.28),
                               new THREE.MeshLambertMaterial({ color: 0xf0c030, side: THREE.DoubleSide }));
  cloth.position.set(0.2, 1.15, 0);
  g.add(cloth);
  return newLook(g, 'cornerflag');
}
// Racecourse furlong post: red and white bands with a numbered disc
function makeFurlongProp(n) {
  const g = new THREE.Group();
  const white = lambert(0xf4f4f0), red = lambert(0xc02830);
  for (let i = 0; i < 6; i++)
    addPart(g, new THREE.CylinderGeometry(0.05, 0.05, 0.25, 10), i % 2 ? red : white, 0, 0.125 + i * 0.25, 0);
  addPart(g, new THREE.CylinderGeometry(0.3, 0.3, 0.06, 24), red, 0, 1.7, 0, Math.PI / 2, 0, 0);
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = '#f4f4f0'; c.fillRect(0, 0, 128, 128);
  c.fillStyle = '#1c1c24'; c.font = 'bold 100px Georgia, serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(String(n), 64, 68);
  const face = new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(cv) });
  for (const side of [0, 1])
    addPart(g, new THREE.CircleGeometry(0.25, 24), face, 0, 1.7, side ? -0.032 : 0.032, 0, side * Math.PI, 0);
  return newLook(g, 'furlong', [n], { far: 60 });
}
function makeBlockProp() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.34), mat.steel);
  base.position.y = 0.03;
  g.add(base);
  for (const bx of [-0.1, 0.12]) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.3),
                               new THREE.MeshLambertMaterial({ color: 0x2a5ca8 }));
    pad.position.set(bx, 0.13, 0);
    pad.rotation.z = -0.5;
    g.add(pad);
  }
  return newLook(g, 'blocks');
}
function makeGogglesProp() {
  const g = new THREE.Group();
  for (const ex of [-0.07, 0.07]) {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 10), mat.glass);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(ex, 0.1, 0);
    g.add(lens);
  }
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.02),
                               new THREE.MeshLambertMaterial({ color: 0x2a2a3a }));
  strap.position.y = 0.1;
  g.add(strap);
  return newLook(g, 'goggles');
}
// One arrow, point down: steel head, shaft and three feathers
function makeArrowStick(feather, cock, broad = false) {
  const g = new THREE.Group();
  const steel = lambert(broad ? 0x5c646e : 0xb8c0c8);
  addPart(g, new THREE.CylinderGeometry(0.014, 0.014, 0.76, 6), mat.woodL, 0, 0.47, 0);
  const head = addPart(g, new THREE.ConeGeometry(broad ? 0.055 : 0.028, broad ? 0.15 : 0.1, broad ? 4 : 8), steel,
                       0, broad ? 0.075 : 0.05, 0, Math.PI, 0, 0);
  if (broad) head.scale.z = 0.35;
  for (let i = 0; i < 3; i++) {
    const fin = new THREE.Group();
    addPart(fin, new THREE.BoxGeometry(0.055, 0.17, 0.008), lambert(i ? feather : cock), 0.036, 0.73, 0);
    fin.rotation.y = i / 3 * Math.PI * 2;
    g.add(fin);
  }
  addPart(g, new THREE.CylinderGeometry(0.019, 0.016, 0.03, 6), lambert(cock), 0, 0.86, 0);
  return g;
}
// An arrow come to rest at a slant, point in the grass
function makeArrowProp(feather = 0xd94848, cock = 0xf4f0e4, broad = false) {
  const g = new THREE.Group();
  const arrow = makeArrowStick(feather, cock, broad);
  arrow.rotation.z = 0.95;
  arrow.position.y = 0.02;
  g.add(arrow);
  return newLook(g, 'arrow', [feather, cock, broad]);
}
function makeGolfBallProp() {
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8),
                           new THREE.MeshLambertMaterial({ color: 0xf2f2f0 }));
  b.position.y = 0.14;
  const g = new THREE.Group();
  g.add(b);
  return newLook(g, 'golfball');
}
function makeOarProp() {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 6), mat.dark);
  shaft.rotation.z = Math.PI / 2;
  shaft.position.y = 0.12;
  g.add(shaft);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.24), lambert(0x1f5fae));
  blade.position.set(1.4, 0.12, 0);
  g.add(blade);
  return newLook(g, 'oar');
}
// See-through outline of something to be put in place, shown during its quest
const ghosts = [];
function makeGhost(g) {
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide });
  ITEMS.plain(g);                    // just the shape of it
  g.traverse(o => { if (o.isMesh) { o.material = m; o.castShadow = false; } });
  g.visible = false;
  ghosts.push(g);
  return g;
}
function showGhosts() {
  for (const p of points)
    if (ghosts.includes(p.mesh)) p.mesh.visible = !p.taken && questById(p.questId).state === 'active';
}
// The real thing, hidden until it is put in place
function standAt(g, x, z) {
  g.position.set(x, 0, z);
  g.visible = false;
  scene.add(g);
  return g;
}
// feed buckets round the stable yard
for (const [px, pz] of [[100, -29], [120, -29], [110, -43.5], [124, -40]])
  addPoint('muckout', px, pz, 2, 'Press E to pick up the feed bucket', 'Feed bucket', makeBucketProp());
// furlong markers on the racecourse turf
for (const [px, pz, n] of [[96, -88, 3], [120, -70, 2], [144, -88, 1]])
{
  const p = addPoint('gallops', px, pz, 3.5, 'Press E to check the furlong marker', 'Marker checked', makeFurlongProp(n));
  p.reveal = p.mesh;   // checked, not taken
}
// corner flags at the football pitch
for (const [px, pz] of [[167, 20], [217, 20], [167, 52], [217, 52]])
  addPoint('pitchmark', px, pz, 2.5, 'Press E to plant the corner flag', 'Corner flag', makeGhost(makeFlagProp())).reveal = standAt(makeFlagProp(), px, pz);
// starting blocks in the outside lanes of the athletics track
for (const [px, pz] of [[118, 20.5], [118, 55.4], [96, 39], [140, 39]])
  addPoint('blocks', px, pz, 2.5, 'Press E to set the starting blocks', 'Blocks set', makeGhost(makeBlockProp())).reveal = standAt(makeBlockProp(), px, pz);
// goggles round the pool deck
for (const [px, pz] of [[168, -37], [192, -37], [192, -23]])
  addPoint('goggles', px, pz, 2, 'Press E to pick up the goggles', 'Goggles', makeGogglesProp())
    .mesh.position.x += px === 168 ? 0.55 : 0;        // beside the bridge's iron, which lies on the same spot
// stray arrows down the archery field
for (const [px, pz] of [[172, -44], [180, -55], [188, -46], [196, -53], [166, -54]])
  addPoint('strays', px, pz, 2, 'Press E to pick up the arrow', 'Stray arrow', makeArrowProp());
// golf balls in the rough
for (const [px, pz] of [[100, 82], [74, 98], [134, 112], [104, 128]])
  addPoint('rough', px, pz, 2, 'Press E to pick up the golf ball', 'Golf ball', makeGolfBallProp());
// oars along the lake bank, on the grass outside its fence and clear of the ferry landing
for (const [px, pz] of [[206, -78], [207.5, -103], [178, -112]])
  addPoint('oars', px, pz, 2.5, 'Press E to pick up the oar', 'Oar', makeOarProp());

// The watchfire on the summit of the boulder hill: an unlit pyre until you climb
// up and light it, then a beacon you can see across the valley. A ring of stone
// from the hill, an iron basket and stacked logs are one mesh. The flames are
// another, and the smoke, sparks and halo a third: both move in their shaders.
const watchfire = new THREE.Group();
{
  const P = [], C = [], c = new THREE.Color(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  // adds one part, in flat colour, to the list
  const part = (geo, color, x, y, z, rx = 0, ry = 0, rz = 0, to = [P, C]) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.applyMatrix4(m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)));
    c.set(color);
    to[0].push(...g.attributes.position.array);
    for (let i = 0; i < g.attributes.position.count; i++) to[1].push(c.r, c.g, c.b);
  };
  const mesh = ([p, col], material) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const o = new THREE.Mesh(g, material);
    watchfire.add(o);
    return o;
  };
  const TAU = Math.PI * 2, pick = (list, i) => list[(i * 7 + (i >> 1)) % list.length];

  // the founder's ring: three courses of stone, sunk into the crown of the hill
  const greys = [0xaaa392, 0x978f80, 0xb8b09d, 0xa19a8a, 0x8d8678];
  for (const [y, h, r, n, off] of [[-0.3, 0.5, 0.86, 9, 0], [0.2, 0.26, 0.8, 9, 0.5], [0.46, 0.22, 0.75, 8, 0.2]])
    for (let i = 0; i < n; i++) {
      const a = (i + off) / n * TAU, w = TAU * r / n - 0.01, out = (i * 5 % 3) * 0.018, g = new THREE.BoxGeometry(w, h - 0.025, 0.36, 1, 1, 1);
      const v = g.attributes.position;                   // no two quite alike, and the outer edges worn
      for (let k = 0; k < v.count; k++) {
        const outer = v.getZ(k) > 0;
        v.setXYZ(k, v.getX(k) * (outer ? 1.12 : 0.66), v.getY(k) - (outer && v.getY(k) > 0 ? 0.03 : 0), v.getZ(k));
      }
      part(g, pick(greys, i + n), Math.sin(a) * (r + out), y + h / 2 + (i % 3) * 0.008, Math.cos(a) * (r + out), 0, a, 0);
    }
  part(new THREE.CylinderGeometry(0.66, 0.66, 0.3, 14), 0x3a342e, 0, 0.42, 0);           // ash and earth inside
  // the fire basket: flared bars held by two hoops
  const iron = 0x2c2d31;
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * TAU;
    part(new THREE.CylinderGeometry(0.022, 0.026, 0.86, 5), iron, Math.sin(a) * 0.63, 0.98, Math.cos(a) * 0.63, 0.24, a, 0);
    part(new THREE.ConeGeometry(0.045, 0.12, 5), iron, Math.sin(a) * 0.745, 1.45, Math.cos(a) * 0.745, 0.24, a, 0);
  }
  for (const [y, r] of [[0.8, 0.6], [1.22, 0.7]]) part(new THREE.TorusGeometry(r, 0.028, 5, 24), iron, 0, y, 0, Math.PI / 2);
  // the wood: laid crosswise in the basket, with more leant together on top
  const bark = [0x6e4a2e, 0x5f3f27, 0x7b5535, 0x68452b], cut = 0xc79a62;
  const log = (r, l, i, ...at) => {
    part(new THREE.CylinderGeometry(r * 0.94, r, l, 7), pick(bark, i), ...at);
    part(new THREE.CylinderGeometry(r * 0.76, r * 0.8, l + 0.016, 7), cut, ...at);        // pale sawn ends
  };
  for (let k = 0; k < 4; k++) for (let i = -1; i <= 1; i++) {
    const u = i * 0.27, l = (i ? 0.86 : 1.06) + k * 0.05, y = 0.66 + k * 0.17;
    if (k % 2) log(0.088, l, k * 3 + i + 1, u, y, 0, Math.PI / 2, 0.06 * i, 0);
    else log(0.088, l, k * 3 + i + 1, 0, y, u, Math.PI / 2, Math.PI / 2 + 0.05 * i, 0);
  }
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * TAU + 0.2;
    log(0.07, 1.02 + (i % 3) * 0.09, i, Math.sin(a) * 0.29, 1.66, Math.cos(a) * 0.29, -0.5, a, 0);
  }
  for (let i = 0; i < 9; i++) {                            // kindling
    const a = i * 2.4;
    part(new THREE.CylinderGeometry(0.014, 0.018, 0.5, 4), 0xb08a55, Math.sin(a) * 0.36, 1.32, Math.cos(a) * 0.36, -0.9, a, 0);
  }
  const u = { uT: NATURE.time, uUp: { value: 0 }, uNight: { value: 0 } };   // uUp: 0 unlit to 1 well alight
  // the lamp in the flames shines down from the middle, so the outside of the ring would
  // stay black after dark: it takes a warm, wavering colour of its own instead
  const warm = new THREE.MeshLambertMaterial({ vertexColors: true });
  warm.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = 'uniform float uT, uUp, uNight;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>',
      'totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .42, .13) * uUp * (.1 + .3 * uNight) * (1. + .14 * sin(uT * 7.) + .1 * sin(uT * 12.7));');
  };
  const pyre = mesh([P, C], warm);
  pyre.castShadow = pyre.receiveShadow = true;

  // ---- everything that burns ----
  // glowing coals between the logs
  const coal = [[], []];
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, r = 0.12 + (i * 7 % 10) / 10 * 0.44;
    part(new THREE.IcosahedronGeometry(0.07 + (i % 3) * 0.02, 0), [0xff7a1c, 0xffb040, 0xe8501a][i % 3], Math.sin(a) * r, 0.6 + (i % 5) * 0.14, Math.cos(a) * r, i, i, 0, coal);
  }
  const flame = new THREE.Group();
  watchfire.add(flame);
  flame.add(mesh(coal, new THREE.MeshBasicMaterial({ vertexColors: true })));
  // squares that turn to face you. at = where, how = half its width, height, its own number, kind
  const squares = list => {
    const g = new THREE.BufferGeometry(), at = [], how = [], uv = [], I = [];
    list.forEach(([x, y, z, w, h, seed, kind], i) => {
      for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { at.push(x, y, z); how.push(w, h, seed, kind); uv.push(a, b); }
      I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    });
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    g.setAttribute('how', new THREE.Float32BufferAttribute(how, 4));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(I);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 4, 0), 20);
    return g;
  };
  const HEAD = 'attribute vec4 how; uniform float uT, uUp, uNight; varying vec2 vUv; varying vec4 vHow;\n';
  const NOISE = `
    float fH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float fN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(fH(i),fH(i+vec2(1,0)),f.x),mix(fH(i+vec2(0,1)),fH(i+vec2(1,1)),f.x),f.y);}`;
  const tongues = [[0, 0.72, 0, 0.92, 3.1, 1.7, 0]];
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.4; tongues.push([Math.sin(a) * 0.42, 0.78 + (i % 2) * 0.12, Math.cos(a) * 0.42, 0.42, 1.35 + (i * 5 % 4) * 0.2, 5 + i * 3.3, 0]); }
  const fire = new THREE.Mesh(squares(tongues), new THREE.ShaderMaterial({
    uniforms: u, side: THREE.DoubleSide,
    vertexShader: HEAD + `void main(){ vUv = uv; vHow = how;
      vec4 at = modelMatrix * vec4(position, 1.);
      at.xz += normalize(vec2(viewMatrix[0][0], viewMatrix[2][0])) * uv.x * how.x * mix(.5, 1., uUp);
      at.y += uv.y * how.y * uUp * (1. + .1 * sin(uT * 5.3 + how.z * 4.) + .06 * sin(uT * 11. + how.z));
      gl_Position = projectionMatrix * viewMatrix * at; }`,
    // four flat colours, one inside the other, with ragged edges that run upwards
    fragmentShader: 'uniform float uT; varying vec2 vUv; varying vec4 vHow;' + NOISE + `
      void main(){
        float y = vUv.y, s = vHow.z, tall = vHow.y;
        float n = fN(vec2(vUv.x * 1.5 + s, y * tall * 1.3 - uT * 2.3)), k = fN(vec2(vUv.x * 3.4 - s, y * tall * 2.6 - uT * 3.6));
        float x = vUv.x + (n - .5) * 1.1 * y + sin(uT * 2.1 + s + y * 3.) * .13 * y;
        float wide = .92 * pow(max(1. - y, 0.), .8) * smoothstep(-.16, .2, y);
        float in_ = 1. - abs(x) / max(wide, .001) - (k - .3) * (.35 + y * .75);
        if (in_ < 0.) discard;
        vec3 c = in_ < .2 ? vec3(.83, .125, .012) : in_ < .44 ? vec3(1., .32, .022) : in_ < .7 ? vec3(1., .64, .08) : vec3(1., .87, .39);
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  flame.add(fire);
  // halo (0), smoke (1) and sparks (2), laid over one another in one go
  const airs = [[0, 2.2, 0, 7.5, 15, 0, 0], [0, 1.9, 0, 2.6, 5.2, 0, 0]];
  for (let i = 0; i < 9; i++) airs.push([0, 0, 0, 0.5, 1, i / 9, 1]);
  for (let i = 0; i < 18; i++) airs.push([0, 0, 0, 0.035, 0.07, (i * 0.618) % 1, 2]);
  const air = new THREE.Mesh(squares(airs), new THREE.ShaderMaterial({
    uniforms: u, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: HEAD + `varying float vAge; void main(){ vUv = uv; vHow = how; vAge = 0.;
      vec3 p = position; float w = how.x, s = how.z;
      if (how.w > 1.5) { vAge = fract(uT * (.2 + s * .12) + s * 7.); float a = s * 40. + vAge * 3.;
        p = vec3(sin(a) * (.25 + vAge * 1.1) + vAge * .7, 1.5 + vAge * 5.2, cos(a) * (.25 + vAge * 1.1)); w *= 1. - vAge * .6; }
      else if (how.w > .5) { vAge = fract(uT * .085 + s);
        p = vec3(vAge * vAge * 3.2 + sin(s * 30. + vAge * 4.) * .3, 2.7 + vAge * 6., cos(s * 50. + vAge * 3.) * .3); w *= .7 + vAge * 2.6; }
      vec4 at = viewMatrix * modelMatrix * vec4(p, 1.);
      float far = clamp((length(at.xyz) - 15.) / 45., 0., 1.4);
      if (how.x > 5.) w *= 1. + far;               // the beacon the valley sees
      at.xy += vec2(uv.x, uv.y * 2. - 1.) * w;
      if (how.w < .5) {
        at.xyz *= 1. - min(1.6 / max(length(at.xyz), 2.), .8);     // in front of the stones, not cut by them,
        vAge = cameraPosition.y + dot(viewMatrix[1].xyz, at.xyz) - modelMatrix[3].y;   // and gone before it meets the ground
        vAge = (vAge - .2 + far * 5.) / (2. + far * 9.);
      }
      gl_Position = projectionMatrix * at; }`,
    fragmentShader: `uniform float uT, uUp, uNight; varying vec2 vUv; varying vec4 vHow; varying float vAge;
      void main(){
        float r = length(vec2(vUv.x, vUv.y * 2. - 1.)), soft = max(0., 1. - r); vec4 c;
        float beat = 1. + .07 * sin(uT * 7.) + .05 * sin(uT * 12.7);
        if (vHow.w > 1.5) { float a = smoothstep(0., .4, soft) * smoothstep(1., .6, vAge); c = vec4(vec3(1., .62 - vAge * .3, .16) * a, a); }
        else if (vHow.w > .5) { float a = smoothstep(0., .8, soft) * sin(vAge * 3.1416) * mix(.34, .4, uNight);
          c = vec4(mix(vec3(.72, .71, .7), mix(vec3(.42, .27, .2), vec3(.17, .19, .3), min(1., vAge * 1.8)), uNight) * a, a); }
        else c = vec4(vec3(1., .5, .16) * soft * soft * beat * smoothstep(0., 1., vAge) * (vHow.x > 5. ? mix(.04, .5, uNight) : mix(.1, .3, uNight)), 0.);
        gl_FragColor = c * uUp;          // these are screen colours already: they are added to the picture as they are
      }`,
  }));
  air.renderOrder = 5;
  flame.add(air);
  flame.visible = false;
  const glow = new THREE.PointLight(0xffa040, 0, 26, 2);
  glow.position.y = 2.1;
  watchfire.add(glow);
  Object.assign(watchfire.userData, { flame, glow, up: u.uUp, night: u.uNight, lit: false });
  watchfire.position.set(HILL.x, HILL.height, HILL.z);
  scene.add(watchfire);
  addObstacle(HILL.x, HILL.z, 0.8, 0.8, HILL.height - 0.5, HILL.height + 3);   // nobody hops into the flames
}
// quietly: it was already burning when the village was last left
function lightWatchfire(quietly) {
  watchfire.userData.lit = true;
  if (quietly) watchfire.userData.up.value = 1;
}
// Mine to light or see lit; and once somebody else in the lobby has theirs burning
// I see that too, unless lighting it is what I still have to do (`wf` in their pose).
function watchfireBurns() {
  if (watchfire.userData.lit) return true;
  if (!net.mode || questById('watchfire').state === 'active') return false;
  for (const rp of remotePlayers.values()) if (rp.tgt && rp.tgt.wf) return true;
  return false;
}
function watchfireTick(dt) {
  const w = watchfire.userData, on = watchfireBurns(), up = w.up.value, t = NATURE.time.value;
  if (!on && !up) return;
  w.up.value = Math.max(0, Math.min(1, up + (on ? dt : -dt) / 1.6));      // catches, rather than being there all at once
  w.flame.visible = w.up.value > 0;
  w.night.value = DAY.night;
  // the light on the stones and the grass wavers with the flames
  w.glow.intensity = w.up.value * (5 + 15 * DAY.night) * (1 + 0.1 * Math.sin(t * 7) + 0.07 * Math.sin(t * 12.7) + 0.05 * Math.sin(t * 19.1));
}
addPoint('watchfire', HILL.x, HILL.z, 3.2, 'Press E to light the founder\'s watchfire', null, null,
  q => { lightWatchfire(); setReady(q); }).minY = HILL.height - 0.6;

// ---- Main-story points ----
// your old room in the loft (minY keeps it from triggering on the floors below)
addPoint('homecoming', -46.6, -30, 2.6, 'Press E to look around your old room', null, null,
  q => { toast('Dusty trophies, the old ping-pong table... good to be back.'); setReady(q); }).minY = 5;
addPoint('lantern', 0, 0, 3.4, 'Press E to haul the old lantern up', 'Lantern', null);
addPoint('forge', 81, 11, 2, 'Press E to collect the ore', 'Iron ore', makeOreMesh());
addPoint('forge', 78, 14, 2, 'Press E to collect the ore', 'Iron ore', makeOreMesh());
addPoint('festival', 0, 0, 3.4, 'Press E to hang the festival lantern', null, null,
  q => {
    putDown('lantern', q.id);
    wellLantern.visible = true;
    toast('The founder\'s lantern glows over the well once more');
    setReady(q);
  });

// the mended lantern, hung from the well crossbar at the end of the story
const wellLantern = makeLanternMesh(1.6);
wellLantern.position.set(0.62, 2.02, 0);
wellLantern.visible = false;
addPart(wellLantern, new THREE.CylinderGeometry(0.012, 0.012, 0.27, 6), mat.metal, 0, 0.365, 0);   // its hook, up to the bar
scene.add(wellLantern);

// festival decorations: strings of flags between the plaza lamps + warm light at the well
function startFestival() {
  const flagMats = [0xd94848, 0xe8d84a, 0x4878c8, 0x48a848]
    .map(c => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }));
  const corners = [[-8, -8], [8, -8], [8, 8], [-8, 8]];
  for (let i = 0; i < 4; i++) {
    const [ax, az] = corners[i], [bx, bz] = corners[(i + 1) % 4];
    for (let t = 1; t <= 7; t++) {
      const f = t / 8;
      const flag = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.3, 4), flagMats[t % 4]);
      flag.rotation.x = Math.PI; // hang point-down from the sagging line
      flag.position.set(ax + (bx - ax) * f, 3.0 - Math.sin(f * Math.PI) * 0.4, az + (bz - az) * f);
      scene.add(flag);
    }
  }
  const glow = new THREE.PointLight(0xffc878, 4, 16, 2);
  glow.position.set(0, 2.6, 0);
  addLamp(glow);
}

// The festival is lit, the village is out — and so is the man at the back of
// the crowd, who has been away twelve years. His story starts here (see dad.js).
function festivalCrowd() { if (typeof dadArrive === 'function') dadArrive(); }

// ================= Main story, part two =================
// Festival crate: open top with bunting, lanterns and streamers inside
function makeCrateMesh() {
  const g = new THREE.Group();
  addPart(g, new THREE.BoxGeometry(0.55, 0.4, 0.55), mat.woodL, 0, 0.2, 0);
  for (const y of [0.05, 0.37]) addPart(g, new THREE.BoxGeometry(0.59, 0.06, 0.59), mat.wood, 0, y, 0);
  addPart(g, new THREE.BoxGeometry(0.48, 0.02, 0.48), mat.dark, 0, 0.395, 0);
  const cols = [0xd94848, 0xf0c838, 0x4878c8, 0x48a848, 0xd858a0].map(lambert);
  for (const [i, x, z, r] of [[1, -0.13, -0.1, 0.12], [4, 0.12, -0.12, 0.11], [2, 0.02, 0.09, 0.11]]) {
    addPart(g, new THREE.SphereGeometry(r, 10, 7), cols[i], x, 0.44, z);
    addPart(g, new THREE.CylinderGeometry(0.035, 0.035, 0.03, 8), mat.dark, x, 0.44 + r, z);
  }
  // pennants hung over the front and one side
  for (let i = 0; i < 5; i++) {
    const t = (i - 2) * 0.115, drop = 0.33 - Math.cos((i - 2) * 0.7) * 0.05;
    addPart(g, new THREE.ConeGeometry(0.055, 0.14, 3), cols[i], t, drop, 0.31, Math.PI, 0, 0).scale.z = 0.25;
    addPart(g, new THREE.ConeGeometry(0.055, 0.14, 3), cols[(i + 2) % 5], 0.31, drop, t, Math.PI, Math.PI / 2, 0).scale.z = 0.25;
  }
  addPart(g, new THREE.TorusGeometry(0.07, 0.014, 5, 14), cols[0], -0.16, 0.46, 0.15, 1.2, 0.4, 0);
  return newLook(g, 'fcrate');
}
// Ribbon chest: lid thrown back, ribbons spilling over the front
function makeChestMesh() {
  const g = new THREE.Group();
  const brass = lambert(0xd9b23c);
  addPart(g, new THREE.BoxGeometry(0.6, 0.3, 0.4), mat.woodD, 0, 0.15, 0);
  addPart(g, new THREE.BoxGeometry(0.54, 0.02, 0.34), mat.dark, 0, 0.301, 0);
  addPart(g, new THREE.BoxGeometry(0.62, 0.12, 0.42), mat.wood, 0, 0.44, -0.29, -1.25, 0, 0);
  for (const x of [-0.24, 0.24]) addPart(g, new THREE.BoxGeometry(0.05, 0.31, 0.42), brass, x, 0.15, 0);
  addPart(g, new THREE.BoxGeometry(0.09, 0.1, 0.03), brass, 0, 0.22, 0.21);
  const cols = [0xd03048, 0xf0c838, 0x3c78d0, 0xf4f0e4, 0x9a4fc8].map(lambert);
  for (const [i, x, z] of [[0, -0.19, -0.05], [1, -0.03, 0.03], [2, 0.14, -0.06], [4, 0.2, 0.07], [3, -0.11, -0.1]]) {
    addPart(g, new THREE.CylinderGeometry(0.075, 0.075, 0.06, 14), cols[i], x, 0.35, z, 0.5, 0, x * 2);
    addPart(g, new THREE.CylinderGeometry(0.025, 0.025, 0.066, 8), mat.dark, x, 0.35, z, 0.5, 0, x * 2);
  }
  for (const [i, x, len] of [[0, -0.16, 0.26], [1, -0.08, 0.17], [2, 0.1, 0.27], [4, 0.17, 0.2]]) {
    addPart(g, new THREE.BoxGeometry(0.045, 0.012, 0.13), cols[i], x, 0.325, 0.155);
    addPart(g, new THREE.BoxGeometry(0.045, len, 0.012), cols[i], x, 0.33 - len / 2, 0.218, 0, 0, x * 0.3);
  }
  return newLook(g, 'chest');
}
// The five broken pieces of the founder, in statueOrder
const shardStone = lambert(0xa4a498), shardBreak = lambert(0xc6c4b6);
const shardNames = ['Statue base', 'Statue legs', 'Statue torso', 'Statue head', 'Lantern arm'];
function makeShardMesh(piece) {
  const g = new THREE.Group();
  const add = (geo, ...at) => addPart(g, geo, shardStone, ...at);
  if (piece === 0) {          // stepped base with a chipped corner
    add(new THREE.BoxGeometry(0.62, 0.12, 0.62), 0, 0.06, 0);
    add(new THREE.BoxGeometry(0.48, 0.1, 0.48), 0, 0.17, 0);
    for (const x of [-0.09, 0.09]) addPart(g, new THREE.BoxGeometry(0.12, 0.03, 0.2), shardBreak, x, 0.235, 0);
    addPart(g, new THREE.IcosahedronGeometry(0.09, 0), shardBreak, 0.29, 0.1, 0.29);
  } else if (piece === 1) {   // a pair of legs in boots
    for (const x of [-0.1, 0.1]) {
      add(new THREE.CylinderGeometry(0.085, 0.07, 0.42, 9), x, 0.29, 0);
      add(new THREE.CylinderGeometry(0.095, 0.095, 0.05, 9), x, 0.26, 0);
      add(new THREE.BoxGeometry(0.14, 0.1, 0.26), x, 0.05, 0.05);
    }
    add(new THREE.BoxGeometry(0.36, 0.1, 0.2), 0, 0.52, 0);
    addPart(g, new THREE.BoxGeometry(0.3, 0.02, 0.15), shardBreak, 0, 0.575, 0, 0, 0, 0.06);
  } else if (piece === 2) {   // a coat, broken at neck and one shoulder
    add(new THREE.CylinderGeometry(0.21, 0.16, 0.42, 10), 0, 0.24, 0).scale.z = 0.65;
    add(new THREE.SphereGeometry(0.1, 9, 7), -0.22, 0.38, 0);
    add(new THREE.CylinderGeometry(0.065, 0.055, 0.3, 8), -0.26, 0.23, 0.02, 0, 0, -0.12);
    add(new THREE.BoxGeometry(0.36, 0.05, 0.25), 0, 0.09, 0);
    for (const x of [-0.055, 0.055]) add(new THREE.BoxGeometry(0.09, 0.16, 0.03), x, 0.37, 0.135, -0.15, 0, x * 7);
    for (const y of [0.17, 0.25]) add(new THREE.SphereGeometry(0.018, 6, 5), 0, y, 0.125);
    addPart(g, new THREE.CylinderGeometry(0.075, 0.08, 0.03, 8), shardBreak, 0, 0.46, 0, 0, 0, 0.12);
    addPart(g, new THREE.CylinderGeometry(0.07, 0.07, 0.03, 8), shardBreak, 0.21, 0.37, 0, 0, 0, Math.PI / 2);
  } else if (piece === 3) {   // bearded head in a brimmed hat
    addPart(g, new THREE.CylinderGeometry(0.09, 0.11, 0.08, 9), shardBreak, 0, 0.04, 0);
    add(new THREE.SphereGeometry(0.17, 12, 9), 0, 0.23, 0).scale.y = 1.1;
    add(new THREE.ConeGeometry(0.03, 0.08, 4), 0, 0.23, 0.175, 0.3, 0, 0);
    add(new THREE.SphereGeometry(0.12, 9, 7), 0, 0.13, 0.085).scale.y = 1.1;
    for (const x of [-0.062, 0.062]) {
      addPart(g, new THREE.SphereGeometry(0.024, 7, 5), mat.dark, x, 0.265, 0.148);
      add(new THREE.BoxGeometry(0.07, 0.02, 0.03), x, 0.3, 0.155, 0, 0, x * -3);
    }
    add(new THREE.CylinderGeometry(0.27, 0.27, 0.03, 16), 0, 0.345, 0);
    add(new THREE.CylinderGeometry(0.14, 0.165, 0.14, 12), 0, 0.42, 0);
  } else {                    // forearm with a stone lantern in its fist
    addPart(g, new THREE.CylinderGeometry(0.085, 0.085, 0.03, 9), shardBreak, -0.36, 0.09, 0, 0, 0, Math.PI / 2);
    add(new THREE.CylinderGeometry(0.06, 0.08, 0.42, 9), -0.15, 0.09, 0, 0, 0, Math.PI / 2);
    add(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 9), 0.03, 0.09, 0, 0, 0, Math.PI / 2);
    add(new THREE.SphereGeometry(0.08, 9, 7), 0.11, 0.09, 0);
    add(new THREE.TorusGeometry(0.06, 0.014, 6, 12), 0.19, 0.1, 0, Math.PI / 2, 0, 0);
    for (const y of [0.02, 0.27]) add(new THREE.BoxGeometry(0.2, 0.04, 0.2), 0.34, y, 0);
    for (const x of [-1, 1]) for (const z of [-1, 1]) add(new THREE.BoxGeometry(0.03, 0.22, 0.03), 0.34 + x * 0.08, 0.145, z * 0.08);
    addPart(g, new THREE.SphereGeometry(0.06, 8, 6), shardBreak, 0.34, 0.13, 0);
    add(new THREE.ConeGeometry(0.13, 0.09, 4), 0.34, 0.335, 0, 0, Math.PI / 4, 0);
  }
  return newLook(g, 'shard' + piece);
}

// -- Quest: invitations (tour of the village) --
addPoint('invites', 54, 7.4, 2, 'Press E to hand the grocer an invitation', 'Invitation delivered', null);
addPoint('invites', 57.4, -6.6, 2, 'Press E to hand the tavernkeeper an invitation', 'Invitation delivered', null);
addPoint('invites', 3.6, -55.6, 2, 'Press E to hand the family an invitation', 'Invitation delivered', null);
addPoint('invites', 9.4, 46.8, 2, 'Press E to hand over an invitation', 'Invitation delivered', null);

// -- Quest: hidden decoration crates --
addPoint('crates', -40.7, -31.8, 1.8, 'Press E to drag out the crate', 'Crate found', makeCrateMesh());
addPoint('crates', 2, -61.4, 1.8, 'Press E to open the old crate', 'Crate found', makeCrateMesh(), undefined, 3.05).minY = 2.5;
addPoint('crates', 60, -16.6, 1.8, 'Press E to pull the crate from the weeds', 'Crate found', makeCrateMesh());
addPoint('crates', -66.8, 6.8, 1.8, 'Press E to check behind the shelter', 'Crate found', makeCrateMesh());
addPoint('crates', 46, 4, 1.8, 'Press E to look under the stall', 'Crate found', makeCrateMesh());

// -- Quest: stage timber --
for (const [lx, lz] of [[-33, -41], [-27.5, -52], [-38, -46], [-44, -38], [-17, -42], [-29, -36]])
  addPoint('timber', lx, lz, 2, 'Press E to gather the log', 'Log', makeStageLogMesh());

// the blacksmith raises the stage on the plaza when the timber quest is turned in
function buildStage() {
  const g = new THREE.Group();
  fbox(g, 3, 0.42, 5, mat.woodL, 0, 0.21, 0);
  for (const [px, pz] of [[-1.35, -2.3], [-1.35, 2.3]]) {
    fbox(g, 0.14, 2.6, 0.14, mat.woodD, px, 1.3, pz);
  }
  fbox(g, 0.1, 0.5, 4.9, mat.rug, -1.35, 2.35, 0); // back banner
  g.position.set(-13.5, 0, 0);
  scene.add(g);
  addPlatform(-13.5, 0, 1.5, 2.5, 0.42);
  toast('The blacksmith raises a stage on the plaza!');
}

// -- Quest: ring-road posters --
// Each shelter gets a real poster on the back panel, hidden until the player pins it up.
function pinPosterAt(x, z) {
  let best = null, bestD = 1e9;
  for (const sh of busShelters) {
    const d = Math.hypot(sh.x - x, sh.z - z);
    if (d < bestD) { bestD = d; best = sh; }
  }
  // The printed face is pinned to the OUTER face of the shelter's back panel, so
  // it reads from the pavement. Sitting on the bench you are on the other side of
  // the glass — a plane has only one face, so from in there the poster used to
  // vanish entirely. It gets a paper back as well: plain purple, the way the
  // reverse of a pinned-up poster looks through a bus shelter window.
  const g = new THREE.Group();
  const printed = makePoster('FESTIVAL', 'AT THE WELL', '#8a3ca8');
  const print = newLook(new THREE.Group().add(printed), 'poster');
  print.rotation.y = Math.PI;         // facing the pavement the player pins it from
  g.add(print);
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.05),
                               new THREE.MeshBasicMaterial({ color: 0x7a3596 }));
  paper.position.z = 0.006;           // just inside the print, facing the bench
  g.add(paper);
  g.scale.set(0.82, 0.82, 1);
  g.position.set(0, 1.3, -0.37);      // outer face of the shelter's back panel
  g.visible = false;
  best.group.add(g);
  return g;
}
// Two on the village ring road; the other two are pinned at the sports-park
// bus shelters once sports.js has built them (see the end of that file) —
// busShelters only holds the ring-road stops at this point in the load order.
for (const [px, pz] of [[4.8, -68.8], [-66.8, 5.2]])
  addPoint('posters', px, pz, 2.2, 'Press E to pin up a festival poster', 'Poster pinned', null)
    .reveal = pinPosterAt(px, pz);

// -- Quest: the lamplight order (visual puzzle) --
// each plaza lamp gets a coloured pennant; the banner at the well shows the order
const lampSeq = ['green', 'red', 'blue', 'yellow'];
let lampProg = 0;
const lampDefs = [
  { x: -8, z: -8, color: 'red',    hex: 0xd94848 },
  { x:  8, z: -8, color: 'yellow', hex: 0xe8d84a },
  { x: -8, z:  8, color: 'blue',   hex: 0x4878c8 },
  { x:  8, z:  8, color: 'green',  hex: 0x48a848 },
];
for (const L of lampDefs) {
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.42),
                              new THREE.MeshLambertMaterial({ color: L.hex }));
  flag.position.set(L.x + 0.24, 2.3, L.z);
  scene.add(flag);
  addPoint('lamplight', L.x + Math.sign(L.x) * 0.6, L.z + Math.sign(L.z) * 0.6, 2.2,
           `Press E to light the ${L.color} lamp`, null, null, q => {
    if (L.color === lampSeq[lampProg]) {
      lampProg++;
      if (lampProg === lampSeq.length) setReady(q);
      else toast(`The ${L.color} lamp glows softly (${lampProg}/${lampSeq.length})`);
    } else {
      lampProg = 0;
      toast("The flames gutter out — that was not the founder's order.");
    }
    return 'keep';
  });
}
{ // the colour banner at the well: squares numbered first to last
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 88;
  const cx = cv.getContext('2d');
  cx.fillStyle = '#2e2418'; cx.fillRect(0, 0, 256, 88);
  const cols = ['#48a848', '#d94848', '#4878c8', '#e8d84a'];
  cx.font = 'bold 22px Georgia, serif'; cx.textAlign = 'center'; cx.fillStyle = '#f0e2c0';
  cols.forEach((c, i) => {
    cx.fillText(String(i + 1), 14 + i * 62 + 22, 22);
    cx.fillStyle = c; cx.fillRect(14 + i * 62, 30, 44, 44);
    cx.fillStyle = '#f0e2c0';
  });
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  // it glows a little, so the order can be read after dark. The frame is in plaza.js
  const face = new THREE.MeshLambertMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.25 });
  for (const s of [1, -1]) {             // the right way round from either side
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.52), face);
    banner.position.set(0, 1.65, 2.1 + s * 0.016);
    banner.rotation.y = s > 0 ? 0 : Math.PI;
    scene.add(banner);
  }
}

// -- Quest: the hedge maze (south-east field) --
{
  // A proper 15x15 hedge maze: one entrance in the north wall (49, -37), the
  // ribbon chest at the heart (49, -47). The heart is only a few metres from
  // the gate as the crow flies, but the only route there runs ~60 cells
  // through the whole maze, past eleven dead ends.
  const rows = [
    '#####0#########',
    '#000#0#0#00000#',
    '#0###0#0#0#0#0#',
    '#00000#000#0#0#',
    '#0#####0###0###',
    '#000#00000#000#',
    '###0#######0#0#',
    '#000#00000#0#0#',
    '#0###0###0###0#',
    '#0#000#0#00000#',
    '#0###0#0#####0#',
    '#000#0#000#000#',
    '###0#0#0#0#0###',
    '#00000#0#00000#',
    '###############',
  ];
  const CELL = 2, X0 = 38, Z0 = -36; // north-west corner; entrance faces the village
  const isHedge = (r, c) => rows[r]?.[c] === '#';
  // the walls you cannot walk through: one per straight run of hedge
  for (let r = 0; r < rows.length; r++) {
    let run = -1;
    for (let col = 0; col <= rows[r].length; col++) {
      if (isHedge(r, col)) { if (run < 0) run = col; }
      else if (run >= 0) {
        const len = col - run;
        addObstacle(X0 + (run + len / 2) * CELL, Z0 - (r + 0.5) * CELL, len * CELL / 2, CELL / 2, 0, 2.4);
        run = -1;
      }
    }
  }

  // ---- how it looks: all the hedges are one mesh, all the paths another ----
  let seed = 7315;                   // seeded, so the maze looks alike for everyone
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const paint = (size, base, draw) => {
    const cv = Object.assign(document.createElement('canvas'), { width: size, height: size }), c = cv.getContext('2d');
    if (base) { c.fillStyle = base; c.fillRect(0, 0, size, size); }
    // whatever crosses an edge is drawn again on the far side, so the picture tiles
    draw(c, (x, y, reach, one) => {
      for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
        if (x + dx < -reach || x + dx > size + reach || y + dy < -reach || y + dy > size + reach) continue;
        c.save(); c.translate(x + dx, y + dy); one(); c.restore();
      }
    });
    const map = new THREE.CanvasTexture(cv);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 8;
    return map;
  };
  // small pointed leaves, layer upon layer, the last ones the lightest
  const foliage = (c, tiled, layers, size = 512, keep = () => true) => {
    for (const [n, light, sat, len] of layers) for (let i = 0; i < n; i++) {
      const turn = rnd() * 6.28, l = len * (0.75 + rnd() * 0.5), w = l * 0.36;
      const hue = 98 + rnd() * 28, li = light + rnd() * 7 - 3, x = rnd() * size, y = rnd() * size;
      if (!keep(x, y)) continue;
      tiled(x, y, l, () => {
        c.rotate(turn);
        for (const s of [1, -1]) {   // the two halves of a leaf catch the light differently
          c.fillStyle = `hsl(${hue} ${sat}% ${li + s * 2.5}%)`;
          c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(0, s * w * 2, l, 0); c.fill();
        }
      });
    }
  };
  // the inside of the hedge: shade, bare twigs and a few leaves
  const inside = paint(512, '#0f1c10', (c, tiled) => {
    foliage(c, tiled, [[700, 17, 27, 15]]);
    c.lineCap = 'round';
    for (let i = 0; i < 90; i++) {
      const lean = rnd() * 1.6 - 0.8, l = 40 + rnd() * 60, bend = rnd() * 30 - 15, wide = 2 + rnd() * 4, li = 22 + rnd() * 16;
      tiled(rnd() * 512, rnd() * 512, l + 10, () => {
        c.rotate(lean);
        c.strokeStyle = `hsl(28 30% ${li}%)`;
        c.lineWidth = wide; c.beginPath(); c.moveTo(0, l); c.quadraticCurveTo(bend, 0, 0, -l); c.stroke();
        c.lineWidth = wide * 0.55; c.beginPath(); c.moveTo(bend * 0.5, 0); c.lineTo(bend * 0.5 + (bend > 0 ? 22 : -22), -30); c.stroke();
      });
    }
    foliage(c, tiled, [[260, 23, 32, 13]]);
  });
  // the outside: leaves with nothing behind them, thin in places, so there are holes to look into
  const BIG = 1024;                  // a big picture, so the same leaves seldom come round again
  const holes = Array.from({ length: 95 }, () => [rnd() * BIG, rnd() * BIG, 12 + rnd() * rnd() * 50, 0.6 + rnd() * 0.8]);
  const wrapped = d => Math.min(Math.abs(d), BIG - Math.abs(d));
  const leaves = paint(BIG, null, (c, tiled) => foliage(c, tiled,
    [[4000, 25, 32, 15], [4000, 32, 38, 14], [3600, 40, 43, 13], [1300, 51, 50, 11]], BIG,
    (x, y) => holes.every(([hx, hy, r, tall]) => Math.hypot(wrapped(x - hx), wrapped(y - hy) / tall) > r + 5)));
  // trodden earth and gravel, with a few fallen leaves
  const gravel = paint(512, '#83715a', (c, tiled) => {
    for (let i = 0; i < 60; i++) {
      const r = 30 + rnd() * 50, dark = rnd() < 0.5;
      tiled(rnd() * 512, rnd() * 512, r, () => {
        const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
        g.addColorStop(0, dark ? 'rgba(84,68,50,.3)' : 'rgba(168,150,122,.3)');
        g.addColorStop(1, dark ? 'rgba(84,68,50,0)' : 'rgba(168,150,122,0)');
        c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r);
      });
    }
    for (let i = 0; i < 2200; i++) {
      const r = 1.5 + rnd() * rnd() * 6, flat = 0.6 + rnd() * 0.4, turn = rnd() * 3.14, li = 42 + rnd() * 26;
      tiled(rnd() * 512, rnd() * 512, r + 2, () => {
        c.rotate(turn);
        c.fillStyle = 'rgba(50,40,30,.45)'; c.beginPath(); c.ellipse(1, 1.4, r, r * flat, 0, 0, 7); c.fill();
        c.fillStyle = `hsl(34 ${10 + li % 9}% ${li}%)`; c.beginPath(); c.ellipse(0, 0, r, r * flat, 0, 0, 7); c.fill();
      });
    }
    for (let i = 0; i < 70; i++) {
      const turn = rnd() * 6.28, hue = 45 + rnd() * 60;
      tiled(rnd() * 512, rnd() * 512, 10, () => {
        c.rotate(turn);
        c.fillStyle = `hsl(${hue} 34% 30%)`;
        c.beginPath(); c.moveTo(-8, 0); c.quadraticCurveTo(0, 6, 8, 0); c.quadraticCurveTo(0, -6, -8, 0); c.fill();
      });
    }
  });

  // A mesh put together from grids of points: at(i, j) gives [x, y, z, nx, ny, nz, u, v, shade]
  const builder = () => {
    const P = [], N = [], U = [], C = [], I = [];
    return {
      grid(ni, nj, at) {
        const first = P.length / 3;
        for (let j = 0; j <= nj; j++) for (let i = 0; i <= ni; i++) {
          const [x, y, z, a, b, c, u, v, s] = at(i, j), l = Math.hypot(a, b, c) || 1;
          P.push(x, y, z); N.push(a / l, b / l, c / l); U.push(u, v); C.push(...(s.length ? s : [s, s, s]));
        }
        for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) {
          const a = first + j * (ni + 1) + i, b = a + 1, c = a + ni + 1, d = c + 1;
          I.push(a, b, d, a, d, c);
        }
      },
      mesh(mat) {
        const g = new THREE.BufferGeometry();
        for (const [name, list, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]])
          g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
        g.setIndex(I);
        const m = new THREE.Mesh(g, mat);
        m.receiveShadow = true;
        scene.add(m);
        return m;
      },
    };
  };

  const SEG = 4, STEP = CELL / SEG;  // points along each cell
  const bump = (x, y, z) => { const s = Math.sin(x * 12.99 + y * 37.7 + z * 78.23) * 43758.5453; return s - Math.floor(s); };
  // No two stretches alike: slow waves of colour, light, fullness and height, each -1 to 1
  const wave = (x, z, n) => (Math.sin(x * 0.83 + z * 0.41 + n * 2.1) + Math.sin(z * 1.13 - x * 0.37 + n * 4.7) + Math.sin((x + z) * 0.29 + n)) / 3;
  const tint = (x, z, light) => {
    const warm = wave(x, z, 1), l = light * (1.3 + 0.3 * wave(x, z, 2));
    return [l * (1 + 0.38 * warm), l * (1 + 0.06 * warm), l * (1 - 0.3 * warm)];
  };
  // where in the picture a straight stretch of hedge starts: somewhere else for each
  const start = (r, c, dr, dc) => {
    while (isHedge(r - (dc ? 1 : 0), c - (dr ? 1 : 0)) && !isHedge(r + dr - (dc ? 1 : 0), c + dc - (dr ? 1 : 0))) { if (dr) c--; else r--; }
    return [bump(r, dr + 2, c + dc * 3), bump(c, dc + 5, r + dr * 3)];
  };
  // which way is into the hedge from a point on its edge (a, b count points from the corner)
  const inward = (a, b) => {
    let dx = 0, dz = 0;
    for (const sx of [-1, 1]) for (const sz of [-1, 1])
      if (isHedge(Math.floor((b + sz * 0.5) / SEG), Math.floor((a + sx * 0.5) / SEG))) { dx += sx; dz += sz; }
    return Math.abs(dx) + Math.abs(dz) === 0 ? [0, 0] : [Math.sign(dx), Math.sign(dz)];
  };
  // height, how far the leaves stand back, how much light gets there. The clipped
  // faces only ever stand back from the walls you bump into, never out past them.
  const PROFILE = [[0, 0.1, 0.42], [0.55, 0.03, 0.72], [1.2, 0.02, 0.9], [1.9, 0.04, 1.02], [2.24, 0.1, 1.12], [2.38, 0.26, 1.2]];
  const RIM = PROFILE.length - 1;
  const edge = (a, b, k, deep) => {
    const [y, back, light] = PROFILE[k], [dx, dz] = inward(a, b), x = X0 + a * STEP, z = Z0 - b * STEP;
    const d = back + 0.06 + 0.06 * wave(x, z, 3) + bump(a, k, b) * 0.07 + (k >= RIM - 1 ? deep * 0.4 : deep); // close under the leaves at the top, or sky shows between
    return { x: x + dx * d, y: y + (k > 1 ? (bump(b, k, a) - 0.5) * 0.08 + wave(x, z, 4) * 0.09 * y / 2.4 : 0) - (k >= RIM - 1 ? deep * 0.2 : 0), z: z - dz * d, dx, dz: -dz, light: tint(x, z, light) };
  };
  const hedges = builder(), cores = builder(), paths = builder();
  const DEEP = 0.17;                 // metres from the outer leaves to the dark inside
  const TILE = deep => (deep ? 1.6 : 3.2);   // metres of hedge per picture
  for (let r = 0; r < rows.length; r++) for (let c = 0; c < rows[r].length; c++) {
    const a0 = c * SEG, b0 = r * SEG;
    if (!isHedge(r, c)) {
      // the path, running a little way in under the hedges; darker along their feet
      const cx = X0 + (c + 0.5) * CELL, cz = Z0 - (r + 0.5) * CELL;
      paths.grid(4, 4, (i, j) => {
        const u = i / 2 - 1, v = j / 2 - 1;
        const x = cx + u * (CELL / 2), z = cz - v * (CELL / 2);
        const side = (t, dr, dc) => Math.abs(t) === 1 && isHedge(r + dr * Math.sign(t), c + dc * Math.sign(t));
        const corner = Math.abs(u) === 1 && Math.abs(v) === 1;
        const foot = corner || side(u, 0, 1) || side(v, 1, 0);
        // round the outside of a hedge's corner the path goes in under it both ways
        const round = corner && !side(u, 0, 1) && !side(v, 1, 0) && isHedge(r + v, c + u);
        const px = x + (side(u, 0, 1) || round ? u * 0.45 : 0), pz = z - (side(v, 1, 0) || round ? v * 0.45 : 0);
        return [px, 0.03, pz, 0, 1, 0, px / 2, pz / 2, foot ? 0.75 : 1.3];
      });
      continue;
    }
    for (const [into, deep] of [[hedges, 0], [cores, DEEP]]) {
      // the four faces that look out on a path or a field
      for (const [dr, dc, at] of [
        [-1, 0, i => [a0 + i, b0]], [1, 0, i => [a0 + SEG - i, b0 + SEG]],
        [0, -1, i => [a0, b0 + SEG - i]], [0, 1, i => [a0 + SEG, b0 + i]],
      ]) {
        if (isHedge(r + dr, c + dc)) continue;
        const [u0, v0] = start(r, c, dr, dc);
        into.grid(SEG, RIM, (i, k) => {
          const [a, b] = at(i), e = edge(a, b, k, deep), up = k === RIM ? 1.2 : k === RIM - 1 ? 0.5 : 0;
          const along = (dr ? a : b) * STEP;
          return [e.x, e.y, e.z, dc * 0.6 - e.dx, up, -dr * 0.6 - e.dz, along / TILE(deep) + u0, e.y / TILE(deep) + v0, e.light];
        });
      }
      // the clipped top
      into.grid(SEG, SEG, (i, j) => {
        const a = a0 + i, b = b0 + j, e = edge(a, b, RIM, deep), rim = e.dx || e.dz;
        const x = rim ? e.x : X0 + a * STEP, z = rim ? e.z : Z0 - b * STEP;
        return [x, rim ? e.y : 2.38 + bump(a, 9, b) * 0.09 + wave(x, z, 4) * 0.09 - deep * 0.2, z,
                (bump(a, 3, b) - 0.5) * 0.5 - e.dx * 0.5, 1, (bump(b, 5, a) - 0.5) * 0.5 - e.dz * 0.5,
                x / TILE(deep), z / TILE(deep), tint(x, z, 1.2)];
      });
    }
  }
  hedges.mesh(new THREE.MeshLambertMaterial({ map: leaves, vertexColors: true, alphaTest: 0.5 }));
  cores.mesh(new THREE.MeshLambertMaterial({ map: inside, vertexColors: true })).castShadow = true;
  paths.mesh(new THREE.MeshLambertMaterial({ map: gravel, vertexColors: true }));
}
addPoint('maze', 49, -47, 1.8, 'Press E to take the ribbon chest', 'Ribbon chest', makeChestMesh());

// -- Quest: the founder's riddle (clues point to the hilltop cairn) --
const riddleHeard = new Set();
const riddleClueNPCs = [
  [V[1],  'Baker: "He told my grandmother — stones remember what people forget."'],
  [V[14], 'Tavernkeeper: "He always said he loved the first light of day best."'],
  [V[6],  'Hills man: "Every festival morning he climbed east to watch the valley wake."'],
];
addPoint('riddle', 96.6, 15.8, 3, 'Press E to search the stone cairn', null, null, q => {
  if (riddleHeard.size < riddleClueNPCs.length) {
    toast('Something is here... but the riddle is not complete in your mind.');
    return 'keep';
  }
  setReady(q);
});
addPoint('riddle', 0, -1.8, 2, 'Press E to search the well stones', null, null, () => {
  toast('Old stones, cold water. Not here.');
  return 'keep';
});
addPoint('riddle', 44.5, 6.5, 2, 'Press E to search around the forge', null, null, () => {
  toast('Slag and horseshoes. The founder never waited here.');
  return 'keep';
});

// -- Quest: statue shards, scattered far and wide --
addPoint('shards', 49, -43, 1.8, 'Press E to dig out the stone piece', shardNames[1], makeShardMesh(1));
addPoint('shards', 81.5, 7.5, 2, 'Press E to lift the stone piece', shardNames[0], makeShardMesh(0));
addPoint('shards', 44.5, 5.5, 1.8, 'Press E to pull the piece from the scrap', shardNames[4], makeShardMesh(4));
addPoint('shards', 1.5, -56.8, 1.8, 'Press E to pry up the porch board', shardNames[2], makeShardMesh(2));
addPoint('shards', -44.5, -30, 2, 'Press E to open the dusty box', shardNames[3], makeShardMesh(3), undefined, 5.9).minY = 5;

// -- Quest: raise the founder (assembly on the market plinth) --
const statuePieces = [];
const STATUE_AT = [[0, 0], [0, 0.225], [0, 0.765], [0, 1.2], [0.52, 1.04]];   // where each one goes, in statueOrder
let statuePlaced = 0;
{
  const plinthG = new THREE.Group();
  const stoneMat = new THREE.MeshLambertMaterial({ color: 0x8d8d85 });
  // (the plinth itself, 0.7 high, is modelled in plaza.js)
  // the very pieces that were gathered, each broken face set into the one before it
  const founder = new THREE.Group();
  founder.position.y = 0.7;
  founder.scale.setScalar(1.35);
  plinthG.add(founder);
  for (const [i, [x, y]] of STATUE_AT.entries()) {
    const piece = makeShardMesh(i);
    piece.position.set(x, y, 0);
    piece.traverse(o => { if (o.isMesh) o.castShadow = true; });
    piece.visible = false;
    founder.add(piece);
    statuePieces.push(piece);
  }
  plinthG.position.set(52, 0, -4);
  scene.add(plinthG);
  addObstacle(52, -4, 0.75, 0.75, 0, 3);
}
const statueOrder = ['stone base', 'legs', 'torso', 'head', 'lantern arm'];

// The five pieces lie beside the plinth. Working at the plinth opens a build
// window: choose a piece from the list on the left, Enter to fit it. Pieces
// still have to go on in a supporting order, and the list is jumbled fresh
// each game — so the puzzle is working out which piece holds up which.
const sbEl = document.getElementById('statueBuild');
const sbPartsEl = document.getElementById('sbParts');
const sbMsgEl = document.getElementById('sbMsg');
const sbCtx = document.getElementById('sbCanvas').getContext('2d');
let sbOpen = false, sbQuest = null;

// sbListOrder[row] = which piece that row of the list shows. sbPos is the
// highlighted row; sbSel() turns it back into a piece index.
const sbListOrder = statueOrder.map((_, i) => i);
for (let i = sbListOrder.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  [sbListOrder[i], sbListOrder[j]] = [sbListOrder[j], sbListOrder[i]];
}
let sbPos = 0;
const sbSel = () => sbListOrder[sbPos];

// first row of the jumbled list holding a piece that is not fitted yet
function sbFirstUnplaced() {
  for (let r = 0; r < sbListOrder.length; r++)
    if (!statuePieces[sbListOrder[r]].visible) return r;
  return 0;
}

function openStatueBuild(q) {
  sbQuest = q;
  sbOpen = true;
  uiOpen = true;
  document.exitPointerLock();
  sbPos = sbFirstUnplaced();
  sbMsgEl.textContent = 'Which piece goes on next?';
  sbEl.style.display = 'block';
  drawStatueBuild();
}

function closeStatueBuild() {
  sbOpen = false;
  uiOpen = false;
  sbEl.style.display = 'none';
  grabMouse();
}

// move the highlight to the next/previous piece that is not already fitted
function sbMove(step) {
  const n = sbListOrder.length;
  for (let k = 1; k < n; k++) {
    const r = ((sbPos + step * k) % n + n) % n;
    if (!statuePieces[sbListOrder[r]].visible) { sbPos = r; return; }
  }
}

function sbFit() {
  const i = sbSel();
  if (statuePieces[i].visible) return;
  if (i !== statuePlaced) {
    sbMsgEl.textContent = `The ${statueOrder[i]} has nothing to rest on yet.`;
    return;
  }
  statuePlaced++;
  statuePieces[i].visible = true;
  if (statuePlaced === statueOrder.length) {
    sbMsgEl.textContent = 'The founder stands whole again!';
    drawStatueBuild();
    setReady(sbQuest);
    setTimeout(closeStatueBuild, 1200);
    return;
  }
  sbMsgEl.textContent = `The ${statueOrder[i]} ${statueOrder[i] === 'legs' ? 'settle' : 'settles'} into place (${statuePlaced}/${statueOrder.length}).`;
  sbPos = sbFirstUnplaced();
  spSave();
}

function drawStatueBuild() {
  sbPartsEl.innerHTML = sbListOrder.map((i, r) => {
    const set = statuePieces[i].visible;
    const cls = 'part' + (set ? ' set' : '') + (!set && r === sbPos ? ' sel' : '');
    return `<div class="${cls}">${set ? '✓ ' : ''}${statueOrder[i]}</div>`;
  }).join('');

  // side view of the statue as it stands: fitted pieces solid, the highlighted
  // one sketched in outline where it would go
  const c = sbCtx;
  c.clearRect(0, 0, 150, 230);
  c.fillStyle = '#1e1610';
  c.fillRect(0, 0, 150, 230);
  c.fillStyle = '#8d8d85';
  c.fillRect(27, 186, 70, 32); // the plinth is always there
  const K = 70, X = 62, Y = 186;
  // outlines of the five pieces, in the same measure as the pieces themselves
  const poly = (...p) => { p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); };
  const rect = (x0, y0, x1, y1) => poly([x0, y0], [x1, y0], [x1, y1], [x0, y1]);
  const shapes = [
    () => { rect(-0.31, 0, 0.31, 0.12); rect(-0.24, 0.12, 0.24, 0.23); },
    () => { for (const s of [-1, 1]) poly([s * 0.03, 0], [s * 0.19, 0], [s * 0.18, 0.08], [s * 0.17, 0.27], [s * 0.19, 0.5], [s * 0.18, 0.57], [0, 0.57], [0, 0.46], [s * 0.03, 0.44]); },
    () => { poly([-0.17, 0.02], [0.17, 0.02], [0.18, 0.15], [0.22, 0.36], [0.12, 0.45], [-0.12, 0.45], [-0.22, 0.4], [-0.32, 0.34], [-0.32, 0.1], [-0.21, 0.1], [-0.18, 0.2]); },
    () => { poly([-0.1, 0], [0.1, 0], [0.15, 0.16], [0.15, 0.34], [0.28, 0.34], [0.28, 0.36], [0.16, 0.37], [0.13, 0.5], [-0.13, 0.5], [-0.16, 0.37], [-0.28, 0.36], [-0.28, 0.34], [-0.15, 0.34], [-0.15, 0.16]); },
    () => { rect(-0.35, 0.02, 0.2, 0.16); poly([0.24, 0], [0.44, 0], [0.44, 0.26], [0.36, 0.35], [0.32, 0.35], [0.24, 0.26]); },
  ];
  shapes.forEach((shape, i) => {
    const on = statuePieces[i].visible;
    if (!on && i !== sbSel()) return;
    c.save();
    c.translate(X + STATUE_AT[i][0] * K, Y - STATUE_AT[i][1] * K);
    c.scale(K, -K);
    c.beginPath();
    shape();
    c.restore();
    if (on) { c.fillStyle = '#c8c8bc'; c.fill(); }
    else { c.strokeStyle = '#ffd98a'; c.setLineDash([3, 3]); c.stroke(); c.setLineDash([]); }
  });
}

addEventListener('keydown', e => {
  if (!sbOpen) return;
  if (e.code === 'ArrowUp' || e.code === 'KeyW') { sbMove(-1); drawStatueBuild(); }
  else if (e.code === 'ArrowDown' || e.code === 'KeyS') { sbMove(1); drawStatueBuild(); }
  else if (e.code === 'Enter' || e.code === 'NumpadEnter') { sbFit(); drawStatueBuild(); }
  else if (e.code === 'Backspace') { closeStatueBuild(); return; }
  else return;
  e.preventDefault();
});

addPoint('statue', 52, -2.7, 2.4, 'Press E to work on the founder statue', null, null, q => {
  openStatueBuild(q);
  return 'keep';
});

// -- Quest: festival eve (declared from the stage; minY keeps it stage-only) --
addPoint('eve', -13.5, 0, 2.5, 'Press E to declare the festival open', null, null, q => {
  toast('"...I declare the Founders\' Festival OPEN!"');
  buildNPC(-11.2, 2.4, -Math.PI / 2, 'Hooray for the festival!', 0xd94848, { radius: 2 });
  buildNPC(-11.6, -2.6, -Math.PI / 2, 'Best day of the year!', 0x4878c8, { radius: 2 });
  buildNPC(-16.4, 0.8, Math.PI / 2, 'The founder smiles today!', 0xe8d84a, { radius: 2 });
  setReady(q);
}).minY = 0.35;

// floating festival lanterns over the plaza when the story concludes
function festivalNight() {
  const glowMats = [0xffd980, 0xffb060, 0xffe8b0].map(c => new THREE.MeshBasicMaterial({ color: c }));
  for (let i = 0; i < 12; i++) {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), glowMats[i % 3]);
    const a = (i / 12) * Math.PI * 2;
    orb.position.set(Math.cos(a) * (6 + (i % 3) * 4), 3.6 + (i % 4) * 0.8, Math.sin(a) * (6 + (i % 3) * 4));
    scene.add(orb);
  }
  festivalCrowd();
}

// Bucket carried in the player's hand (child of the camera)
const bucket = new THREE.Group();
{
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.10, 0.18, 12), mat.wood);
  bucket.add(body);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.014, 6, 14), mat.steel);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.09;
  bucket.add(rim);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.02, 12), mat.dark);
  inner.position.y = 0.075;
  bucket.add(inner);
  const waterTop = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.02, 12), mat.water);
  waterTop.position.y = 0.08;
  newLook(bucket, 'bucket');
  const water = newLook(new THREE.Group().add(waterTop), 'water');
  water.visible = false;
  water.name = 'water'; // named so remote copies of the bucket can be filled too
  bucket.add(water);
  hideInCopies(bucket.userData, 'water', water);
}
bucket.position.set(0.38, -0.42, -0.7);
bucket.rotation.z = 0.08;
bucket.visible = false;
camera.add(bucket);

// Other carried items
function handItem(group, px, py, pz, rz = 0) {
  group.position.set(px, py, pz);
  group.rotation.z = rz;
  group.visible = false;
  camera.add(group);
  return group;
}
// Crusty tin loaf, cut end towards you, with one slice fallen forward
const breadHand = new THREE.Group();
{
  const crust = lambert(0xa8622a), top = lambert(0xc88440), crumb = new THREE.MeshBasicMaterial({ color: 0xf0dcb0 }), score = lambert(0xf0d09a);
  const profile = s => {
    const p = new THREE.Shape();
    p.moveTo(-0.075 * s, -0.07 * s);
    p.lineTo(0.075 * s, -0.07 * s);
    p.lineTo(0.078 * s, 0.015 * s);
    p.bezierCurveTo(0.115 * s, 0.03 * s, 0.105 * s, 0.088 * s, 0.05 * s, 0.088 * s);
    p.lineTo(-0.05 * s, 0.088 * s);
    p.bezierCurveTo(-0.105 * s, 0.088 * s, -0.115 * s, 0.03 * s, -0.078 * s, 0.015 * s);
    p.closePath();
    return p;
  };
  const cut = (g, depth, z) => {
    addPart(g, new THREE.ExtrudeGeometry(profile(1), { depth, bevelEnabled: false, curveSegments: 6 }), crust, 0, 0, z - depth);
    addPart(g, new THREE.ShapeGeometry(profile(0.87), 6), crumb, 0, 0.001, z + 0.002);
  };
  const loaf = new THREE.Group();
  cut(loaf, 0.25, 0.1);
  addPart(loaf, new THREE.SphereGeometry(0.085, 12, 8), top, 0, 0.052, -0.03).scale.set(1.02, 0.56, 1.45);
  for (const z of [-0.1, -0.045, 0.01])
    addPart(loaf, new THREE.BoxGeometry(0.11, 0.012, 0.016), score, 0, 0.097, z, 0, 0.5, 0);
  const slice = new THREE.Group();
  cut(slice, 0.022, 0);
  slice.position.set(0.012, -0.018, 0.165);
  slice.rotation.x = -0.42;
  loaf.add(slice);
  loaf.rotation.set(0.12, 0.62, 0);
  breadHand.add(loaf);
}
handItem(newLook(breadHand, 'bread'), -0.33, -0.31, -0.74, -0.04);
const flowersHand = makeBouquetMesh(0xe8dcc0, 0xc83a4a, [0xe873a8, 0xf0c838, 0x9a6ae8, 0xf08038, 0xe04848], 0x6a4022);
handItem(newLook(flowersHand, 'bouquet'), -0.32, -0.4, -0.68, -0.06);
const letterHand = new THREE.Group();
{
  const paper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.012, 0.13), mat.white);
  letterHand.add(paper);
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.014, 8), new THREE.MeshLambertMaterial({ color: 0xa82828 }));
  seal.position.y = 0.012;
  letterHand.add(seal);
}
handItem(newLook(letterHand, 'letter'), -0.2, -0.36, -0.6, 0.1);
const boatHand = makeBoatMesh();
handItem(boatHand, 0.2, -0.46, -0.66, 0.05);
const basketHand = new THREE.Group();
{
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.18), new THREE.MeshLambertMaterial({ color: 0xb08a50 }));
  basketHand.add(b);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.014, 6, 10, Math.PI), mat.woodD);
  handle.position.y = 0.07;
  basketHand.add(handle);
  for (const [gx, gm] of [[-0.05, goodsMats[0]], [0.06, goodsMats[1]]]) {
    const item = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), gm);
    item.position.set(gx, 0.09, 0);
    basketHand.add(item);
  }
}
handItem(newLook(basketHand, 'basket'), -0.3, -0.46, -0.72);
// Wooden tankard: staves, iron bands, a handle and a head of foam
const mugHand = new THREE.Group();
{
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    addPart(mugHand, new THREE.BoxGeometry(0.031, 0.135, 0.012), i % 2 ? mat.wood : mat.woodL, Math.sin(a) * 0.054, 0, Math.cos(a) * 0.054, 0, a, 0);
  }
  addPart(mugHand, new THREE.CylinderGeometry(0.052, 0.052, 0.12, 12), mat.woodD, 0, -0.006, 0);
  for (const y of [-0.045, 0.04]) addPart(mugHand, new THREE.CylinderGeometry(0.064, 0.064, 0.014, 16), mat.steel, 0, y, 0);
  addPart(mugHand, new THREE.TorusGeometry(0.042, 0.011, 7, 14, Math.PI * 1.1), mat.wood, 0.058, 0, 0, 0, 0, -Math.PI * 0.55);
  const foam = lambert(0xfcf6e6);
  for (const [x, z, r] of [[0, 0, 0.042], [0.03, 0.012, 0.028], [-0.028, 0.018, 0.03], [-0.012, -0.03, 0.028], [0.022, -0.026, 0.026], [0.004, 0.034, 0.026]])
    addPart(mugHand, new THREE.SphereGeometry(r, 9, 7), foam, x, 0.07, z).scale.y = 0.75;
  addPart(mugHand, new THREE.SphereGeometry(0.014, 7, 6), foam, -0.02, 0.045, 0.06).scale.y = 2;
}
handItem(newLook(mugHand, 'mug'), 0.18, -0.38, -0.62);
const cakeHand = new THREE.Group();
{
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 12), new THREE.MeshLambertMaterial({ color: 0xe89ab0 }));
  cakeHand.add(base);
  const icing = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.02, 12), mat.white);
  icing.position.y = 0.045;
  cakeHand.add(icing);
  const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 5), new THREE.MeshLambertMaterial({ color: 0xd93030 }));
  cherry.position.y = 0.07;
  cakeHand.add(cherry);
}
handItem(newLook(cakeHand, 'cake'), 0.02, -0.44, -0.78);
function makeLanternMesh(s = 1) {
  const g = new THREE.Group();
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.07 * s, 8, 6),
                              new THREE.MeshBasicMaterial({ color: 0xffdf9a }));
  glow.position.y = 0.11 * s; g.add(glow);
  for (const py of [0.02, 0.2]) {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.15 * s, 0.03 * s, 0.15 * s), mat.dark);
    cap.position.y = py * s; g.add(cap);
  }
  for (const [px, pz] of [[-0.06, -0.06], [0.06, -0.06], [-0.06, 0.06], [0.06, 0.06]]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.02 * s, 0.18 * s, 0.02 * s), mat.dark);
    post.position.set(px * s, 0.11 * s, pz * s); g.add(post);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.04 * s, 0.01 * s, 5, 8), mat.metal);
  ring.position.y = 0.24 * s; g.add(ring);
  return newLook(g, 'lantern', [s]);
}
const lanternHand = makeLanternMesh();
handItem(lanternHand, 0.3, -0.46, -0.68);
const scrollHand = new THREE.Group();
{
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 8),
                              new THREE.MeshLambertMaterial({ color: 0xe8dcc0 }));
  roll.rotation.z = Math.PI / 2;
  scrollHand.add(roll);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.012, 5, 10),
                              new THREE.MeshLambertMaterial({ color: 0xa82838 }));
  band.rotation.y = Math.PI / 2;
  scrollHand.add(band);
}
handItem(newLook(scrollHand, 'scroll'), -0.24, -0.38, -0.6);
// A café tray — the park's refreshments run, kept distinct from the cake the
// pastry chef sends to the plaza.
const trayHand = new THREE.Group();
{
  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.3),
                              new THREE.MeshLambertMaterial({ color: 0xb08a54 }));
  trayHand.add(tray);
  const rim = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.34),
                             new THREE.MeshLambertMaterial({ color: 0x8a6a3c }));
  rim.position.y = -0.02;
  trayHand.add(rim);
  for (const [cx, cz] of [[-0.11, -0.07], [0.11, -0.07]]) {   // two cups
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.11, 10),
                               new THREE.MeshLambertMaterial({ color: 0xf2f2f0 }));
    cup.position.set(cx, 0.07, cz);
    trayHand.add(cup);
    const brew = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 10),
                                new THREE.MeshLambertMaterial({ color: 0x6a4022 }));
    brew.position.set(cx, 0.12, cz);
    trayHand.add(brew);
  }
  const roll = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6),
                              new THREE.MeshLambertMaterial({ color: 0xd9a860 }));
  roll.scale.set(1.4, 0.7, 1);
  roll.position.set(0, 0.05, 0.08);
  trayHand.add(roll);
}
handItem(newLook(trayHand, 'tray'), 0.04, -0.5, -0.72);
// A sushi platter: maki on a pale wooden board, with ginger and wasabi
const sushiHand = new THREE.Group();
{
  addPart(sushiHand, new THREE.BoxGeometry(0.44, 0.025, 0.28), lambert(0xc99c66));
  for (const x of [-0.14, 0.14]) addPart(sushiHand, new THREE.BoxGeometry(0.03, 0.03, 0.26), lambert(0xa87c4a), x, -0.026, 0);
  const rice = lambert(0xfaf6ea), nori = lambert(0x18241c);
  const salmon = lambert(0xf58656), tuna = lambert(0xb42a3a), cucumber = lambert(0x86b85c);
  for (const [x, z, filling] of [[-0.13, -0.07, salmon], [0, -0.07, tuna], [0.13, -0.07, salmon], [-0.065, 0.03, cucumber], [0.065, 0.03, tuna]]) {
    addPart(sushiHand, new THREE.CylinderGeometry(0.046, 0.046, 0.05, 14), nori, x, 0.038, z);
    addPart(sushiHand, new THREE.CylinderGeometry(0.04, 0.04, 0.052, 14), rice, x, 0.039, z);
    addPart(sushiHand, new THREE.CylinderGeometry(0.019, 0.019, 0.054, 10), filling, x, 0.0405, z);
  }
  const ginger = lambert(0xf2b8a8);
  for (const [x, z, turn] of [[0.155, 0.085, 0.3], [0.18, 0.1, 1.2], [0.165, 0.105, 2.2]])
    addPart(sushiHand, new THREE.SphereGeometry(0.032, 8, 5), ginger, x, 0.02 + turn * 0.004, z, 0.2, turn, 0).scale.set(1, 0.25, 0.65);
  addPart(sushiHand, new THREE.ConeGeometry(0.03, 0.032, 8), lambert(0x9cb854), -0.17, 0.028, 0.09);
}
handItem(newLook(sushiHand, 'sushi'), 0.02, -0.48, -0.74);
// And a tennis racket, so the coach's errand is not another grocery basket.
// Built by a function because the tennis opponent needs one in their hand too
// (see updateOpponent in compete.js) — same racket, held by an avatar instead
// of the camera.
function makeRacketMesh() {
  const racketHand = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.3, 8),
                                new THREE.MeshLambertMaterial({ color: 0x2a2a3a }));
  handle.position.y = -0.15;
  racketHand.add(handle);
  const frameM = new THREE.MeshLambertMaterial({ color: 0xd94848 });
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.016, 6, 14), frameM);
  hoop.position.y = 0.14;
  hoop.scale.set(0.82, 1, 1);
  racketHand.add(hoop);
  for (const sx of [-0.055, 0.055]) {              // throat
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.1, 6), frameM);
    arm.position.set(sx, 0.02, 0);
    racketHand.add(arm);
  }
  const strings = new THREE.Mesh(new THREE.CircleGeometry(0.115, 12),
                                 new THREE.MeshLambertMaterial({ color: 0xf0f0f0,
                                   transparent: true, opacity: 0.4, side: THREE.DoubleSide }));
  strings.position.y = 0.14;
  strings.scale.set(0.82, 1, 1);
  racketHand.add(strings);
  return newLook(racketHand, 'racket');
}
const racketHand = makeRacketMesh();
handItem(racketHand, 0.26, -0.44, -0.7, -0.4);
// A javelin, carried at the athletics field and thrown for real (see compete.js).
// Built nose-first along +z like the archery arrow, so the same "point the mesh
// down its own velocity" trick works once it is in the air.
function makeJavelinMesh(len = 2.4) {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.016, len, 7),
                               new THREE.MeshLambertMaterial({ color: 0xd8d4c8 }));
  shaft.rotation.x = Math.PI / 2;
  shaft.castShadow = true;
  g.add(shaft);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.3, 7), mat.steel);
  head.rotation.x = Math.PI / 2;
  head.position.z = len / 2 + 0.13;
  g.add(head);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.22, 8),
                              new THREE.MeshLambertMaterial({ color: 0x6a4a2a }));
  grip.rotation.x = Math.PI / 2;
  grip.position.z = -0.05;
  g.add(grip);
  return newLook(g, 'javelin', [], { far: 60 });
}
const javelinHand = makeJavelinMesh();
handItem(javelinHand, 0.42, -0.42, -0.35);
// the mesh points its nose down +z and the camera looks down -z, so it has to be
// turned about to carry nose-forward rather than trailing back over the shoulder
javelinHand.rotation.set(0.16, Math.PI - 0.2, 0);
const hands = { bucket, bread: breadHand, letter: letterHand, boat: boatHand,
                basket: basketHand, mug: mugHand, cake: cakeHand,
                scroll: scrollHand, lantern: lanternHand, tray: trayHand,
                racket: racketHand, javelin: javelinHand, flowers: flowersHand,
                sushi: sushiHand,
                // the groundsman's, not the one a tennis match gives and takes away
                spareRacket: handItem(makeRacketMesh(), 0.26, -0.44, -0.7, -0.4) };

// ---- Carrying any number of things ----
// Each item belongs to the quest that gave it, so handing one loaf over never
// takes another quest's loaf with it. Repeats are clones of the first.
const carriedFor = {};   // item -> the quests it is being carried for
const spares = {};       // item -> the clones shown beside the first
const SPARE_GAP = { letter: 0.12 }, SPARE_LIFT = { letter: [0.05, 0.09] };   // clear of a second loaf as well: up, nearer
function carry(key, questId) {
  (carriedFor[key] = carriedFor[key] || new Set()).add(questId);
  showCarried(key);
}
function putDown(key, questId) {
  if (carriedFor[key] && carriedFor[key].delete(questId)) showCarried(key);
}
function showCarried(key) {
  const n = carriedFor[key].size, list = spares[key] = spares[key] || [];
  hands[key].visible = n > 0;
  while (list.length > Math.max(0, n - 1)) list.pop().removeFromParent();
  while (list.length < n - 1) {
    const spare = hands[key].clone(true);
    spare.visible = true;
    spare.position.set(0, 0, 0);
    spare.updateMatrixWorld(true);
    const size = new THREE.Box3().setFromObject(spare).getSize(new THREE.Vector3());
    // clear of the first, towards the middle of the view
    const step = (size.x + (SPARE_GAP[key] || 0.03)) * ((heldHome.get(hands[key]) || hands[key].position).x > 0 ? -1 : 1);
    spare.position.copy(heldHome.get(hands[key]) || hands[key].position);   // may have been moved aside
    spare.position.x += step * (list.length + 1);
    const [up, near] = SPARE_LIFT[key] || [0, 0];
    spare.position.y += up;
    spare.position.z += near;
    list.push(spare);
    hands[key].parent.add(spare);
  }
}

// ---- Quest state helpers ----
const greeted = new Set();

function updateMarkers() {
  showGhosts();
  const want = new Map();
  for (const q of quests) {
    if (q.state === 'ready') want.set(q.turnin, '?');
    else if (questAvailable(q) && !want.has(q.giver)) want.set(q.giver, q.main ? '!!' : '!');
    // whoever this step of the quest is about
    else if (q.state === 'active' && q.stages && questStage(q).who)
      for (const n of questStage(q).who()) if (!want.has(n)) want.set(n, '▼');
  }
  for (const n of npcs) {
    const sym = want.get(n) || null;
    if (n.markerSym === sym) continue;
    n.markerSym = sym;
    setMarker(n, sym && sym[0], sym === '?' ? '#a8d8ff' : sym === '!!' ? '#ff4040' : sym === '▼' ? '#ff9440' : '#ffd435');
  }
}

function markGreeted(npc) {
  const q = questById('greet');
  if (q.state !== 'active' || npc === q.giver || greeted.has(npc)) return;
  greeted.add(npc);
  q.progress = greeted.size;
  if (q.progress >= q.total) setReady(q);
  else { toast(`Greeted ${q.progress}/${q.total} villagers`); renderQuests(); }
  spSave();
}

function acceptQuest(q) {
  q.state = q.startReady ? 'ready' : 'active';
  toast(`Quest accepted: ${q.title}`);
  if (q.bubbleActive) setBubble(q.giver, q.bubbleActive);
  if (q.hand && q.handOn === 'active') carry(q.hand, q.id);
  markGreeted(q.giver);
  updateMarkers();
  renderQuests();
  spSave();
}

function setReady(q) {
  q.state = 'ready';
  if (q.hand && q.handOn === 'ready') carry(q.hand, q.id);
  if (q.bubbleReady) setBubble(q.turnin, q.bubbleReady);
  toast(q.readyToast || `${q.title}: objective complete!`);
  updateMarkers();
  renderQuests();
  spSave();
}

function completeQuest(q) {
  q.state = 'done';
  if (q.hand) putDown(q.hand, q.id);
  if (q.id === 'water') bucket.userData.water.visible = false;
  if (q.bubbleDone) setBubble(q.turnin, q.bubbleDone);
  toast(`Quest complete: ${q.title}`);
  if (q.onDone) q.onDone();
  markGreeted(q.turnin);
  updateMarkers();
  renderQuests();
  spSave();
}

function collectPoint(p, q) {
  p.taken = true;
  if (p.mesh) p.mesh.visible = false;
  if (p.reveal) p.reveal.visible = true; // something left behind, rather than picked up
  // a fn returning 'keep' leaves the point active (retryable puzzle spots)
  if (p.fn) {
    if (p.fn(q) === 'keep') { p.taken = false; if (p.mesh) p.mesh.visible = true; }
    spSave();
    return;
  }
  if (q.stages) { stageHit(q, p.thing); return; }
  q.progress++;
  if (q.progress >= q.total) setReady(q);
  else { toast(`${p.thing} (${q.progress}/${q.total})`); renderQuests(); }
  spSave();
}

const promptEl = document.getElementById('prompt');
const toastEl = document.getElementById('toast');
const questPanel = document.getElementById('quests');
let toastTimer = null;
let toastMore = false;     // more news from the same moment: goes under it, not over it
let questsOpen = false;

function toast(msg) {
  if (spLoading) return;   // replaying a save is not news
  const said = toastMore ? toastEl.textContent.split('\n') : [], line = touchWords(String(msg));
  if (!said.includes(line)) said.push(line);
  toastEl.textContent = said.slice(-3).join('\n');
  toastEl.style.opacity = 1;
  toastMore = true;
  queueMicrotask(() => { toastMore = false; });
  clearTimeout(toastTimer);
  // long enough to read
  toastTimer = setTimeout(() => { toastEl.style.opacity = 0; }, Math.min(9000, Math.max(2800, 900 + toastEl.textContent.length * 48)));
}

const questListEl = document.getElementById('questList');
let questHTML = '';
// Written again only when something in it is different, and left where it was scrolled to
function renderQuests() {
  const html = questLogHTML();
  if (html !== questHTML) {
    const at = questListEl.scrollTop;
    questListEl.innerHTML = questHTML = html;
    questListEl.scrollTop = at;
  }
  if (questsOpen) questsMore();
}
// Is there more above or below? The list fades out there, and the hint says how to get to it
function questsMore() {
  const el = questListEl, over = el.scrollHeight - el.clientHeight;
  el.classList.toggle('up', over > 4 && el.scrollTop > 4);
  el.classList.toggle('down', over > 4 && el.scrollTop < over - 4);
  document.getElementById('questMore').textContent = over <= 4 ? '' : ' · ' +
    ({ touch: 'drag to scroll', pad: 'D-pad up / down to scroll', keys: 'up / down arrows to scroll' }[inputMode] || 'wheel or up / down arrows to scroll');
}
questListEl.addEventListener('scroll', questsMore, { passive: true });
addEventListener('resize', () => { if (questsOpen) questsMore(); });
function questLogHTML() {
  const started = quests.filter(q => q.state !== 'none');
  if (!started.length)
    return '<p class="empty">No quests yet — Mum is waiting at home, and villagers with a <span class="mark">!</span> could use your help.</p>'
         + (net.mode ? mpQuestHTML() : '');
  const card = q => {
    let status;
    if (q.state === 'ready') status = q.statusReady;
    else if (q.stages) {
      const st = questStage(q);
      status = `Step ${q.stage + 1}/${q.stages.length}: ${st.text}` +
               (stageNeed(st) > 1 ? ` (${q.progress}/${stageNeed(st)})` : '');
    } else status = q.statusActive + (q.total > 1 ? ` (${q.progress}/${q.total})` : '');
    let extra = '';
    if (q.id === 'riddle' && q.state !== 'none') {
      extra = riddleClueNPCs
        .filter(([n]) => riddleHeard.has(n))
        .map(([, line]) => `<p class="clue">${line}</p>`)
        .join('');
      if (!extra) extra = '<p class="clue none">No clues yet — ask the three keepers.</p>';
    }
    if (q.clues && q.state === 'active') extra = q.clues().map(c => `<p class="clue">${c}</p>`).join('');
    return `<div class="quest"><h3>${q.title}</h3>` +
           `<p>${q.desc}</p>${extra}<p class="status">${status}</p></div>`;
  };
  const main = started.filter(q => q.main && q.state !== 'done');
  const side = started.filter(q => !q.main && q.state !== 'done');
  const done = started.filter(q => q.state === 'done');
  let html = '';
  if (main.length) html += '<p class="sect">Main story</p>' + main.map(card).join('');
  if (side.length) html += '<p class="sect">Side quests</p>' + side.map(card).join('');
  const nextMain = quests.find(q => q.main && questAvailable(q));
  if (nextMain)
    html += `<p class="empty">${nextMain.nudge || 'Mum has something for you at home.'}</p>`;
  const left = quests.filter(q => !q.main && q.state === 'none').length;
  if (left) html += `<p class="empty">${left} more villager${left > 1 ? 's' : ''} with a <span class="mark">!</span> could use your help.</p>`;
  if (net.mode) html += mpQuestHTML();
  // what is finished goes last, by name only
  if (done.length) html += `<p class="sect">Finished (${done.length})</p>` + done.map(q => `<p class="finished">✓ ${q.title}</p>`).join('');
  return html;
}

function nearestInteract() {
  // riding, rowing or swimming takes over the E key entirely
  if (horse || rowing || swimming) {
    let only = null;
    sportsInteract((x, z, r, label, fn) => { if (!only) only = { d: 0, label, fn }; }, true);
    return only;
  }
  if (driving) {
    if (inCarRace()) return null;   // at the wheel from the grid to the flag: only X (pause, exit) ends it early
    return { d: 0, label: 'Press E to park and get out', fn: () => {
      const c = playerCar;
      c.speed = 0;
      driving = false;
      stepOff(c.x, c.z, c.yaw);
      freeMyCar(); // the car stays parked here — anyone may take it now
      if (roadShut && onRingRoad(c)) toast('A race is using this road, so your car is out of the way for now. It will be back right here afterwards.');
    } };
  }
  if (ferry) {
    // only interaction aboard the ferry: step ashore wherever it ties up
    if (ferryDocked())
      return { d: 0, label: `Press E to step ashore at ${ferry.atStop.name}`, fn: leaveFerry };
    return null;
  }
  if (riding) {
    // only interaction while on the bus: get off when it's stopped
    if (riding.waitT > 0.25) {
      return { d: 0, label: 'Press E to get off the bus', fn: () => {
        // from the stop itself: a guest's bus may still be rolling the last few centimetres
        const P = riding.route.PERIM, s = riding.s, off = st => Math.abs((((st - s) % P) + P * 1.5) % P - P / 2);
        const p = ringPos(riding.route, riding.route.stops.find(st => off(st) < 2) ?? s);
        [pos.x, pos.z] = busSpot(p);
        pos.y = PLAYER.height;
        vel.y = 0;
        riding = null;
      } };
    }
    return null;
  }
  // a minigame demands focus: no talking, quests, buses, or cars until it ends
  if (mg) return null;
  let best = null;
  // pull: how much nearer a spot counts, so a quest step beats small talk.
  // Something behind you counts as further off (up to 2 m), so that of two
  // people close together E goes to the one you are facing
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  function cand(x, z, r, label, fn, pull = 0) {
    const dx = x - pos.x, dz = z - pos.z, d = Math.hypot(dx, dz);
    if (d >= r) return;
    const far = d - pull + (d > 0.3 ? 1 - (dx * fx + dz * fz) / d : 0);
    if ((!best || far < best.d) && !sightBlocked(x, z)) best = { d: far, label, fn };
  }
  // NPCs stand at ground level — no talking to them through an upstairs floor
  const feet = pos.y - PLAYER.height;
  const grounded = feet < 1.6;
  // riddle clues: ask the three keepers while the riddle quest is active
  if (grounded && questById('riddle').state === 'active') {
    for (const [n, line] of riddleClueNPCs) {
      if (riddleHeard.has(n)) continue;
      cand(n.group.position.x, n.group.position.z, 3,
           "Press E to ask about the founder's riddle", () => {
        riddleHeard.add(n);
        toast(`${line} (clue ${riddleHeard.size}/${riddleClueNPCs.length})`);
        renderQuests(); // the clue goes into the quest log so it can be re-read
        spSave();
      });
    }
  }
  // Mid-fixture the village keeps its distance: no quest chatter, no pickups,
  // nothing to press E on but the event you entered.
  const inFixture = typeof competitionPaused === 'function' && competitionPaused();
  for (const q of quests) {
    if (!grounded || inFixture) break;
    if ((q.state === 'ready' ? q.turnin : q.giver).raceHidden) continue;   // off a course somebody is using
    const g = q.giver.group.position, t = q.turnin.group.position;
    if (questAvailable(q)) cand(g.x, g.z, 3, 'Press E to talk', () => acceptQuest(q));
    else if (q.state === 'active' && q.remind)
      cand(g.x, g.z, 3, 'Press E to talk', () => { toast(q.remind); markGreeted(q.giver); });
    else if (q.state === 'ready')
      cand(t.x, t.z, 3, q.turninLabel || 'Press E to turn in the quest', () => completeQuest(q), 1);
  }
  for (const p of points) {
    if (p.taken || p.swum || inFixture) continue;
    // high points need the player up there; ground points can't be grabbed from upstairs
    if (p.minY !== undefined ? feet < p.minY : feet > 2.0) continue;
    const q = questById(p.questId);
    if (q.state === 'active' && pointLive(p, q)) cand(p.x, p.z, p.r, p.label, () => collectPoint(p, q), 2);
  }
  // his three keepers, the strongbox pick, and the rest of the sports-park story
  if (typeof dadInteract === 'function') dadInteract(cand, grounded);
  if (!inFixture) townInteract(cand, grounded);
  const gq = questById('greet');
  if (grounded && !inFixture && gq.state === 'active') {
    for (const n of npcs) {
      if (n === gq.giver || greeted.has(n) || n.raceHidden) continue;
      cand(n.group.position.x, n.group.position.z, 2.5, 'Press E to say hello', () => markGreeted(n));
    }
  }
  // board a bus that's stopped at a shelter
  for (const v of vehicles) {
    if (grounded && v.isBus && !v.hidden && v.waitT > 0.4)
      cand(v.mesh.position.x, v.mesh.position.z, 4.5, 'Press E to board the bus', () => { riding = v; });
  }
  // multiplayer: wardrobe, team board, minigame posts, team-quest spots
  mpInteract(cand, grounded, feet);
  // car park toolboxes
  carLotInteract(cand, grounded);
  // the river ferry, at whichever landing a launch is tied up
  riverInteract(cand, grounded);
  // the sports park: horses, the boat, the pool, the ball, golf and archery
  sportsInteract(cand, grounded);
  // the fixtures booth at the park entrance
  competeInteract(cand, grounded);
  // hop into any free car when standing beside it
  if (grounded)
    worldCars.forEach((c, i) => {
      if (c.driver || c.away) return;
      // a car parked in the garage can't be grabbed through its walls: you
      // must stand inside the garage or on the apron in front of the opening
      const carInGarage = c.x > -41.6 && c.x < -36.9 && c.z > -33.2 && c.z < -27;
      if (carInGarage && !inGarageBay(pos.x, pos.z)) return;
      cand(c.x, c.z, Math.max(2.8, carSize(c.type).front + 0.8), `Press E to drive the ${CAR_TYPES[c.type].name}`, () => claimCar(i));
    });
  // small talk or a rest on a bench, only when there is nothing else here to press E for
  if (grounded && !inFixture && !best) {
    benchInteract(cand);
    for (const n of npcs) {
      if (!n.chat || n.raceHidden) continue;
      cand(n.group.position.x, n.group.position.z, 3, 'Press E to talk', () => {
        toast(n.chat[n.chatNext]);
        n.chatNext = (n.chatNext + 1) % n.chat.length;
        markGreeted(n);
      });
    }
  }
  if (grounded && !inFixture && !best && hasBow() && wolvesShootable())
    cand(pos.x, pos.z, 99, 'Press E to loose an arrow', shootArrow);
  return best;
}

// Where to step off the bus at stop p. Friends get off at the same moment, before anyone has
// heard where the others stand: places along the pavement are dealt out in the order of the
// players' ids (as ashoreSpot does by the lake), the first clear and empty one of mine.
function busSpot(p) {
  const all = net.mode ? [myId(), ...remotePlayers.keys()].sort() : [0], n = Math.max(0, all.indexOf(myId()));
  const spots = [];
  for (let i = 0; i < 18; i++) {
    const along = (i % 2 ? 1 : -1) * Math.ceil((i % 9) / 2) * 1.2, out = -5.2 - (i > 8 ? 1.2 : 0);
    const x = p.x + p.dz * out + p.dx * along, z = p.z - p.dx * out + p.dz * along;
    if (!spotBlocked(x, z, groundHeightAt(x, z, 0.5))) spots.push([x, z]);
  }
  for (let i = n; i < spots.length; i += all.length)
    if (![...remotePlayers.values()].some(r => r.tgt && r.tgt.m !== 2 && Math.hypot(r.tgt.x - spots[i][0], r.tgt.z - spots[i][1]) < 0.9)) return spots[i];
  return spots[n % spots.length] || [p.x + p.dz * -5.2, p.z - p.dx * -5.2];
}

function doInteract() {
  // held the same way movement is: the quickest reader in the lobby could
  // otherwise putt, loose an arrow or take a jump while the rest are still
  // stood at the ready-up screen, or during the 3-2-1 itself
  if (typeof competitionCountdown === 'function' && competitionCountdown()) return;
  if (inCarRace()) toast('You stay at the wheel until the race is over.');
  const it = nearestInteract();
  if (it) it.fn();
}

updateMarkers();

addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') return; // typing in a text field
  if (e.code === 'KeyQ' && !e.repeat) {
    questsOpen = !questsOpen;
    questPanel.style.display = questsOpen ? 'flex' : 'none';
    renderQuests();
    if (questsOpen) { questListEl.scrollTop = 0; questsMore(); }
  }
  if (e.code === 'KeyE' && !e.repeat && document.pointerLockElement === renderer.domElement) {
    doInteract();
  }
});

// Circle-vs-obstacle test used by NPC wandering
// (a horse's square box is wider than the horse: those who walk round one skip it, see stepRound)
function npcBlocked(x, z, skipHorses, r = 0.36) {
  for (const o of obstacles) {
    if (skipHorses && o.horse) continue;
    if (o.minX > x + r || o.maxX < x - r || o.minZ > z + r || o.maxZ < z - r) continue;
    if (o.minY > 1.5) continue; // above NPC height
    const nx = Math.max(o.minX, Math.min(x, o.maxX));
    const nz = Math.max(o.minZ, Math.min(z, o.maxZ));
    const dx = x - nx, dz = z - nz;
    if (dx * dx + dz * dz < r * r) return true;
  }
  return false;
}

// ---- making way for horses and cars ----
// Whatever is being ridden or driven, by me or by anyone else, worked out once a frame
const movers = [];
function findMovers(dt) {
  let k = 0;
  const add = (o, v, front, back, half) => {
    const m = movers[k] || (movers[k] = {});
    k++;
    m.x = o.x; m.z = o.z; m.s = Math.sin(o.yaw); m.c = Math.cos(o.yaw);
    m.v = v; m.front = v < 0 ? back : front; m.back = v < 0 ? front : back; m.half = half;
  };
  for (const h of horses) {
    if (h !== horse && !h.remote) continue;
    let v = h.mesh.userData.horse.speed;
    if (h === horse && inPlay() && moveForward()) v = Math.sign(moveForward()) * Math.max(1, Math.abs(h.speed));   // pressing on, even if somebody is in the way
    add(h, v, HORSE_BODY.front, -HORSE_BODY.back, HORSE_BODY.r);
  }
  for (const c of worldCars) {
    if (c.away || (!c.driver && c !== playerCar)) { c.wasX = undefined; continue; }
    const v = c.wasX === undefined ? 0 : ((c.x - c.wasX) * Math.sin(c.yaw) + (c.z - c.wasZ) * Math.cos(c.yaw)) / Math.max(dt, 1e-3);
    c.wasX = c.x; c.wasZ = c.z;
    const k = carSize(c.type);
    add(c, c === playerCar ? c.speed : v, k.front + 0.1, k.back + 0.1, k.hw + 0.5);
  }
  movers.length = k;
}
// Is one of them coming at this villager? They step off its line, whichever side
// is nearer, or wait for it to go by. 1 = stepping aside, 2 = waiting, 0 = neither.
function giveWay(n, dt) {
  const g = n.group.position;
  for (const m of movers) {
    const dx = g.x - m.x, dz = g.z - m.z;
    if (Math.abs(m.v) < 0.4 || Math.abs(dx) > 18 || Math.abs(dz) > 18) continue;
    const along = (dx * m.s + dz * m.c) * Math.sign(m.v), side = dx * m.c - dz * m.s, clear = m.half + 0.2;
    if (along < -m.back - 0.3 || along > m.front + 1 + Math.abs(m.v) * 0.9) continue;
    if (Math.abs(side) >= clear) { if (Math.abs(side) < clear + 1) return 2; continue; }
    const near = side < 0 ? -1 : 1, step = 2.8 * dt;
    for (const s of n.asideT > 0 ? [n.aside] : [near, -near]) {        // one side or the other, no dithering
      const x = g.x + m.c * s * step, z = g.z - m.s * s * step;
      if (npcBlocked(x, z)) continue;
      if (!(n.asideT > 0)) n.aside = s;
      n.asideT = 0.6;
      g.x = x; g.z = z;
      return 1;
    }
    n.asideT = 0;
    return 2;
  }
  return 0;
}
// How much room there is between (x, z) and the nearest horse, ridden or not
const spotAt = { group: { position: { x: 0, z: 0 } } };
function horseRoom(x, z) {
  let gap = Infinity;
  spotAt.group.position.x = x; spotAt.group.position.z = z;
  for (const h of horses)
    if (Math.abs(h.x - x) < 4 && Math.abs(h.z - z) < 4) gap = Math.min(gap, horseGap(spotAt, h.x, h.z, h.yaw));
  return gap;
}
// A step in the direction (ux, uz), bent round any horse that stands in the way
const stepTo = { x: 0, z: 0 }, ROUND_TURNS = [0.5, 0.9, 1.3, 1.7, 2.1];
function stepRound(n, ux, uz, step) {
  const g = n.group.position, room = 0.95;
  stepTo.x = g.x + ux * step; stepTo.z = g.z + uz * step;
  const now = horseRoom(g.x, g.z);
  if (now > room + 1) return stepTo;
  const next = horseRoom(stepTo.x, stepTo.z);
  if (next >= room || next > now) return stepTo;
  const first = n.round || 1;
  // (all the way round one side before trying the other, or they dither in the middle)
  for (const s of [first, -first]) for (const a of ROUND_TURNS) {
    const c = Math.cos(a * s), k = Math.sin(a * s), x = g.x + (ux * c + uz * k) * step, z = g.z + (uz * c - ux * k) * step;
    const r = horseRoom(x, z);
    if ((r < room && r <= now) || npcBlocked(x, z, true)) continue;
    n.round = s;
    stepTo.x = x; stepTo.z = z;
    return stepTo;
  }
  stepTo.x = g.x; stepTo.z = g.z;      // no way round: stand still, and the caller gives up on it
  return stepTo;
}

// Villagers who potter about keep to where they are not in the way: never
// stopping in a doorway, and never setting off across a road
const inDoorway = (x, z) => doors.some(d => Math.hypot(d.x - x, d.z - z) < 1.3);
function strollSpot(g, x, z) {
  if (npcBlocked(x, z, true) || inDoorway(x, z) || STREET.kindAt(x, z) === 1) return false;
  if (STREET.kindAt(g.x, g.z) === 1) return true;         // stepped aside onto it: any way off will do
  for (let i = 1; i < 10; i++) if (STREET.kindAt(g.x + (x - g.x) * i / 10, g.z + (z - g.z) * i / 10) === 1) return false;
  return true;
}
let npcTurn = 0;
function updateNPCs(frameDt, t) {
  findMovers(frameDt);
  npcTurn++;
  const rough = gfx().people < 100;              // the two lowest levels
  for (let i = 0; i < npcs.length; i++) {
    const n = npcs[i];
    if (n.raceHidden) continue;                 // off the course for a fixture, so it stays put
    const g = n.group;
    const dxp = pos.x - g.position.x;
    const dzp = pos.z - g.position.z;
    const dist = Math.hypot(dxp, dzp);
    // Too far off to be drawn, they take their steps a few at a time; and so they
    // do on the lowest levels where one step is less than a dot on the screen
    let dt = frameDt;
    const every = g.gfxFar ? 6 : rough && dist > 45 ? 2 : 1;
    if (every > 1 || n.owed) {
      dt = n.owed = Math.min(0.3, (n.owed || 0) + frameDt);
      if ((npcTurn + i) % every) continue;
      n.owed = 0;
    }
    // during a minigame NPCs keep quiet — no bubbles, no stopping to chat
    const playerNear = !mg && dist < (n.near || 5) && !(n.walk && n.walk.busy) && Math.abs(pos.y - PLAYER.height) < 2 && canHear(g.position.x, g.position.z);

    // Bubble fade + float
    const target = playerNear ? 1 : 0;
    n.bubble.material.opacity += (target - n.bubble.material.opacity) * Math.min(1, dt * 8);
    n.bubble.visible = n.bubble.material.opacity > 0.01;
    if (n.bubble.visible) n.bubble.position.y = 2.35 + n.lift + Math.sin(t * 2 + n.bobPhase) * 0.05;
    if (playerNear) fitBubble(n.bubble);
    if (n.marker) {
      n.marker.visible = !mg; // quest/turn-in markers hidden during minigames too
      n.marker.position.y = (n.markerY || 2.95 + n.lift) + Math.sin(t * 3 + n.bobPhase) * 0.1;
      // a bubble of several lines stands taller: go up out of its way
      const over = n.bubble.position.y + n.bubble.scale.y * (1 - n.bubble.center.y) + 0.36 - n.marker.position.y;
      if (over > 0 && !n.markerY) n.marker.position.y += over * n.bubble.material.opacity;
    }

    let walking = false;
    let wantRot = g.rotation.y;

    if (n.asideT > 0) n.asideT -= dt;
    const way = movers.length && (n.walk || n.radius > 0) ? giveWay(n, dt) : 0;
    if (way) {
      walking = way === 1;
      n.target = null;
      n.waitT = 1 + Math.random();
    } else if (playerNear && !(n.radius > 0 && inDoorway(g.position.x, g.position.z))) {
      // Stop and face the player (but clear the doorway first)
      n.target = null;
      n.waitT = 0.8 + Math.random();
      wantRot = Math.atan2(dxp, dzp);
    } else if (n.walk) {                         // out on the pavements (townsfolk.js)
      walking = walkStep(n, dt);
      if (n.walk.yaw !== null) wantRot = n.walk.yaw;
    } else if (n.radius > 0) {
      const spot = potterSpot(n);                 // the same for everybody in the lobby (townsfolk.js)
      if (spot !== n.spot) { n.spot = spot; n.gaveUp = false; if (n.target) n.target = spot; }
      if (!n.target) {
        n.waitT -= playerNear ? 9 : dt;           // near and not stopped: in a doorway, so move along
        if (n.waitT <= 0 && spot && !n.gaveUp && Math.hypot(spot.x - g.position.x, spot.z - g.position.z) > 0.3) n.target = spot;
      } else {
        const dx = n.target.x - g.position.x;
        const dz = n.target.z - g.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.15) {
          n.target = null;
          n.waitT = 0;
          wantRot = n.homeRot;
        } else {
          const step = Math.min(d, 1.3 * dt);
          const { x: nx, z: nz } = stepRound(n, dx / d, dz / d, step);
          if (npcBlocked(nx, nz, true) || (nx === g.position.x && nz === g.position.z)) {
            n.target = null;
            n.gaveUp = true;                      // something is in the way: wait for the next one
          } else {
            g.position.x = nx;
            g.position.z = nz;
            walking = true;
            wantRot = Math.atan2(dx, dz);
          }
        }
      }
      if (!n.target && !playerNear && n.waitT <= 0) wantRot = n.homeRot;
    }

    // Stand on top of walkable platforms (the festival stage) instead of sinking
    // into them — same rule the player uses, eased so the step up isn't a pop.
    // (somebody who has not moved is asked about only now and then)
    if (walking || n.onX !== g.position.x || n.onZ !== g.position.z || (npcTurn + i) % 20 < every) {
      n.onX = g.position.x; n.onZ = g.position.z;
      n.standY = groundHeightAt(g.position.x, g.position.z, g.position.y);
    }
    const rise = n.standY - g.position.y;
    if (rise) g.position.y = Math.abs(rise) < 1e-3 ? n.standY : g.position.y + rise * Math.min(1, dt * 10);

    // Smooth turn
    let diff = wantRot - g.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    if (Math.abs(diff) > 1e-3) g.rotation.y += diff * Math.min(1, dt * 5);

    // Walk cycle: swing legs and arms
    n.walkAmt += ((walking ? 1 : 0) - n.walkAmt) * Math.min(1, dt * 8);
    if (n.walkAmt > 0.01) {
      n.walkPhase += dt * 9;
      const s = Math.sin(n.walkPhase) * 0.55 * n.stride * n.walkAmt;
      n.legs[0].rotation.x = s;
      n.legs[1].rotation.x = -s;
      n.arms[0].rotation.x = -s * 0.7;
      n.arms[1].rotation.x = n.carries ? 0 : s * 0.7;    // a full hand keeps still
    } else if (n.walkAmt) {
      n.walkAmt = 0;
      n.legs[0].rotation.x = n.legs[1].rotation.x = 0;
      n.arms[0].rotation.x = n.arms[1].rotation.x = 0;
    }
  }
}

// ---------- Single-player save (survives a refresh) ----------
// Everything the story touches that is NOT rebuilt from the quest states —
// puzzle sub-progress, and the few world objects a finished quest leaves behind.
const SP_KEY = 'villagewalk_sp';
let spLoading = false;   // silences toasts/renders while a save is being replayed
let spReady = false;     // no saving until the old save is loaded, or a quick refresh wipes it

// Where you were last, so a refresh drops you back there instead of on your
// porch. On-foot frames always count; driving, riding a horse and riding the
// bus are real ground too and count as well (see main.js) — only swimming,
// rowing and the ferry are left out, since the camera there is over open
// water and reloading into that would be nonsense.
let lastFoot = null;
function spNote(x, y, z, yaw) { lastFoot = { x, y, z, yaw }; }

function spSave() {
  if (spLoading || !spReady) return;
  try {
    localStorage.setItem(SP_KEY, JSON.stringify({
      v: 1,
      quests: quests.map(q => ({ id: q.id, state: q.state, progress: q.progress, stage: q.stage || 0, seen: q.seen })),
      points: points.map((p, i) => (p.taken ? i : -1)).filter(i => i >= 0),
      greeted: [...greeted].map(n => npcs.indexOf(n)).filter(i => i >= 0),
      riddle: riddleClueNPCs.map(([n], i) => (riddleHeard.has(n) ? i : -1)).filter(i => i >= 0),
      where: lastFoot,
      hour: DAY.h,
      finch: finchSpot(),
      lampProg,
      statue: statuePieces.map(m => m.visible),
      flags: {
        water: bucket.userData.water.visible,
        watchfire: watchfire.userData.lit,
        wellLantern: wellLantern.visible,
      },
    }));
  } catch (e) {}
}

function spRestore() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(SP_KEY) || 'null'); } catch (e) {}
  if (!s || s.v !== 1) return;
  spLoading = true;

  for (const sq of s.quests || []) {
    const q = questById(sq.id);
    if (!q) continue;
    q.state = sq.state;
    q.progress = sq.progress || 0;
    q.stage = sq.stage || 0;
    if (sq.seen) q.seen = sq.seen;
  }
  // world left behind by finished quests (the cat on the doorstep, the festival
  // stage, the lit village) — the same hooks that ran the first time round
  for (const q of quests) if (q.state === 'done' && q.onDone) q.onDone();

  for (const i of s.points || []) {
    const p = points[i];
    if (!p) continue;
    p.taken = true;
    if (p.mesh) p.mesh.visible = false;
    if (p.reveal) p.reveal.visible = true;
  }
  for (const i of s.greeted || []) if (npcs[i]) greeted.add(npcs[i]);
  for (const i of s.riddle || []) if (riddleClueNPCs[i]) riddleHeard.add(riddleClueNPCs[i][0]);
  // back to where you left off, as long as the spot is still clear. A spot
  // saved mid-drive or mid-ride sits dead centre in the very car or horse that
  // was saved right back to that same spot (see saveCars/multiplayer.js and
  // the horses' own state) — that always reads as blocked, so step off to the
  // side the way getting out of a vehicle normally does, instead of giving up
  // on the saved spot entirely and dropping back on the porch.
  // Somebody an older save left shut in Dad's bungalow, or in a corner with no
  // way out, is let out here too.
  const w = s.where;
  if (w && isFinite(w.x) && isFinite(w.z)) {
    let wx = w.x, wz = w.z, feet = groundHeightAt(wx, wz, (isFinite(w.y) ? w.y : 0) - PLAYER.height);
    if (lockedIn(wx, wz)) { wx = BUNGALOW.x; wz = BUNGALOW.z + 8; feet = 0; }
    else if (spotBlocked(wx, wz, feet) || ownBoxes(wx, wz).length || (feet < 0.5 && !roomAt(wx, wz) && !canWalkOff(wx, wz, feet)))
      [wx, wz] = exitSpot(w.x, w.z, w.yaw || 0, feet);
    pos.set(wx, groundHeightAt(wx, wz, feet) + PLAYER.height, wz);
    if (isFinite(w.yaw)) yaw = w.yaw;
    lastFoot = { x: pos.x, y: pos.y, z: pos.z, yaw };
  }

  lampProg = s.lampProg || 0;
  (s.statue || []).forEach((on, i) => { if (on && statuePieces[i]) statuePieces[i].visible = true; });
  statuePlaced = (s.statue || []).filter(Boolean).length;

  const f = s.flags || {};
  if (f.water) bucket.userData.water.visible = true;
  if (f.watchfire) lightWatchfire(true);
  if (f.wellLantern) wellLantern.visible = true;

  // what you are carrying, and what the villagers have to say, both follow from
  // the quest states rather than being saved separately
  for (const q of quests) {
    if (q.hand && q.handOn !== 'stage' && (q.state === 'ready' || (q.handOn === 'active' && q.state === 'active')))
      carry(q.hand, q.id);
    if (q.state === 'done' && q.bubbleDone) setBubble(q.turnin, q.bubbleDone);
    else if (q.state === 'ready' && q.bubbleReady) setBubble(q.turnin, q.bubbleReady);
    // an errand is ready from the start: what is said then is whoever sent you saying it
    else if ((q.state === 'active' || (q.startReady && q.state === 'ready')) && q.bubbleActive) setBubble(q.giver, q.bubbleActive);
  }

  if (wellLantern.visible) putDown('lantern', 'festival');   // already hung on the well
  dadRestore();
  if (isFinite(s.hour)) DAY.h = s.hour;
  townRestore(s.finch);
  spLoading = false;
  updateMarkers();
  renderQuests();
}

// a browser can close without warning, so save on the way out as well as after
// every step forward
addEventListener('beforeunload', spSave);

// ---------- Reset progress (the button on the Esc overlay) ----------
// Wipes the story and the team-quest tallies, but leaves your look, your cars,
// the horses and the minigame high scores alone.
function resetProgress() {
  spLoading = true;              // stop the beforeunload save writing it all back
  for (const key of [SP_KEY, TEAM_KEY]) localStorage.removeItem(key);
  location.reload();
}

{
  const box = document.getElementById('resetBox');
  const confirmEl = document.getElementById('resetConfirm');
  const btn = document.getElementById('resetBtn');
  box.addEventListener('click', e => e.stopPropagation()); // the overlay itself means "play"
  btn.addEventListener('click', () => { btn.style.display = 'none'; confirmEl.style.display = 'block'; });
  document.getElementById('resetNo').addEventListener('click', () => {
    confirmEl.style.display = 'none';
    btn.style.display = '';
  });
  document.getElementById('resetYes').addEventListener('click', resetProgress);
}
