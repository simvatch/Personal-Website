// quests.js — NPCs, single-player quests, story content, interactions
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

// ---------- NPCs ----------
const npcs = [];

function makeBubble(text) {
  const fontSize = 42, padX = 30, padY = 22, tail = 26;
  const canvas = document.createElement('canvas');
  let ctx = canvas.getContext('2d');
  ctx.font = `bold ${fontSize}px Georgia, serif`;
  const tw = ctx.measureText(text).width;
  canvas.width = Math.ceil(tw + padX * 2);
  canvas.height = fontSize + padY * 2 + tail;
  ctx = canvas.getContext('2d');

  const w = canvas.width, bh = fontSize + padY * 2, r = 20;
  ctx.fillStyle = 'rgba(255,252,240,0.96)';
  ctx.strokeStyle = 'rgba(74,58,40,0.9)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(r, 3);
  ctx.lineTo(w - r, 3);
  ctx.quadraticCurveTo(w - 3, 3, w - 3, r);
  ctx.lineTo(w - 3, bh - r);
  ctx.quadraticCurveTo(w - 3, bh, w - r, bh);
  ctx.lineTo(w / 2 + 16, bh);
  ctx.lineTo(w / 2, bh + tail - 4);
  ctx.lineTo(w / 2 - 16, bh);
  ctx.lineTo(r, bh);
  ctx.quadraticCurveTo(3, bh, 3, bh - r);
  ctx.lineTo(3, r);
  ctx.quadraticCurveTo(3, 3, r, 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.font = `bold ${fontSize}px Georgia, serif`;
  ctx.fillStyle = '#3a2c1e';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, bh / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  const sprMat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthTest: false });
  const spr = new THREE.Sprite(sprMat);
  spr.renderOrder = 999;
  const s = 0.010;
  spr.scale.set(canvas.width * s, canvas.height * s, 1);
  return spr;
}

function buildNPC(x, z, rotY, phrase, shirtColor, opts = {}) {
  const { hairColor = 0x3a2a18, radius = 2.5 } = opts;
  const g = new THREE.Group();
  const shirt = new THREE.MeshLambertMaterial({ color: shirtColor });
  const skin  = new THREE.MeshLambertMaterial({ color: 0xe8b890 });
  const pants = new THREE.MeshLambertMaterial({ color: 0x4a4a5c });
  const hairM = new THREE.MeshLambertMaterial({ color: hairColor });

  const legs = [];
  for (const sx of [-0.13, 0.13]) {
    const hip = new THREE.Group();
    hip.position.set(sx, 0.72, 0);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.72, 0.22), pants);
    leg.position.y = -0.36;
    leg.castShadow = true;
    hip.add(leg);
    g.add(hip);
    legs.push(hip);
  }

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 0.32), shirt);
  torso.position.y = 1.05;
  torso.castShadow = true;
  g.add(torso);

  const arms = [];
  for (const sx of [-0.36, 0.36]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(sx, 1.3, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.6, 0.18), shirt);
    arm.position.y = -0.28;
    arm.castShadow = true;
    shoulder.add(arm);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.16), skin);
    hand.position.y = -0.6;
    shoulder.add(hand);
    g.add(shoulder);
    arms.push(shoulder);
  }

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), skin);
  head.position.y = 1.62;
  head.castShadow = true;
  g.add(head);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.255, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.45), hairM);
  cap.position.y = 1.64;
  g.add(cap);

  const bubble = makeBubble(phrase);
  bubble.position.y = 2.35;
  g.add(bubble);

  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  scene.add(g);

  const npc = {
    group: g, bubble, legs, arms,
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
buildNPC( 16.0, -10.4, Math.PI,       "Fresh bread, just baked!",      0xd9a03c);
buildNPC(-12.4,  12.6,  0,            "Have you seen my cat?",         0x3c78a8);
buildNPC( 16.6,  12.4,  0,            "Welcome, traveler!",            0x5c9c4a);
buildNPC(  2.8,   2.8, -Math.PI*0.75, "The well water is sweet.",      0x8a5ca8, { hairColor: 0x6a5a3a });
buildNPC( -6,   -20,    Math.PI*0.2,  "Mind the fences!",              0x4a8a8a);
buildNPC( 20,     2,   -Math.PI/2,    "I hear the hills are lovely.",  0xa8703c, { hairColor: 0x8a2a1a, radius: 4 });
buildNPC(-20,     3,    Math.PI/2,    "Stay awhile, stranger.",        0x707c8c, { hairColor: 0xd9c090, radius: 4 });
buildNPC( -9.2, -33.5,  Math.PI/2,    "Not many visitors out here.",   0x9c4a6a);
buildNPC( -9.0,  36.5,  Math.PI/2,    "Watch the lamp posts at dusk.", 0x3c5ca8, { hairColor: 0x2a2a2a });
buildNPC( 14.2,  13.8,  Math.PI/2,    "Make yourself at home.",        0x6a8a3c, { radius: 0 });
buildNPC(  2.4, -55,   -Math.PI*0.3,  "The kids love the new house!",  0xd97a3c, { radius: 3 });
// Market-square folk and new-quarter residents (indices 12–19)
buildNPC( 53,    8.6,  Math.PI,      "Everything's fresh today!",       0x3c8a5c);
buildNPC( 44.8, -7.8,  0,            "Walk-ins welcome!",               0xd95c8a);
buildNPC( 56.6, -7.2,  0,            "Coldest ale in the valley!",      0x8a4a2a, { radius: 1.2 }); // clear of the tavern doorway
buildNPC( 45.6,  6.6, -Math.PI/2,    "Mind the sparks!",                0x555560, { hairColor: 0x1a1a1a, radius: 0.8 }); // clear of the smithy doorway
buildNPC( 59.6,  7.2,  Math.PI/2,    "Try my honey cakes!",             0xe8d8c0, { hairColor: 0x8a5a2a });
buildNPC( 52,    2,    Math.PI,      "Market day is the best day.",     0xa8a83c, { radius: 5 });
buildNPC(-46,   -7.6,  Math.PI,      "Quiet out west, isn't it?",       0x6a7a9c);
buildNPC( 10.5,  46,   0,            "The flowers up north are lovely.", 0xc87ab0, { radius: 3 });

// Twenty more villagers: a livelier village, and people out along the new
// avenue and around the sports park.
buildNPC(-34,   -14,   Math.PI/2,    "Grand day for a walk.",            0x4a6a9c, { radius: 4 });
buildNPC(-18,   -40,   0,            "I lost a glove out here somewhere.", 0xb06a3c, { radius: 3 });
buildNPC( 24,   -34,  -Math.PI/2,    "That maze has beaten me twice.",   0x7a9c4a, { radius: 2 });
buildNPC(-58,    22,   Math.PI/2,    "The west lane needs resurfacing.", 0x9c5a7a, { radius: 3 });
buildNPC( 30,    44,  -Math.PI*0.4,  "Careful on that hill, it sheds rocks.", 0x5a8a9c, { radius: 3 });
buildNPC(-24,    58,   Math.PI,      "Best hedges in the county, mine.", 0x8a8a4a, { radius: 2 });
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
spN.groom      = buildNPC(110, -30.5, 0,          "The stalls want mucking out. (E)", 0x8a6a4a, { radius: 0 });
spN.jockey     = buildNPC(120, -68,  Math.PI,     "Fancy a turn round the course? (E)", 0xd94848, { radius: 2 });
spN.groundsman = buildNPC(180,  18,  Math.PI,     "Pitch wants marking out. (E)",     0x4a8a4a, { radius: 2 });
spN.trackRef   = buildNPC(118,  16,  Math.PI,     "Need a hand with the blocks. (E)", 0xa8a8c8, { radius: 2 });
spN.coach      = buildNPC(166, -30,  -Math.PI/2,  "Someone has lost their goggles. (E)", 0x2f9ec4, { radius: 0 });
spN.archer     = buildNPC(160, -46,  -Math.PI/2,  "Arrows all over the field. (E)",   0x6a8a3c, { radius: 2 });
spN.pro        = buildNPC(102,  74,  -Math.PI/2,  "Balls in the rough again. (E)",    0xe8e2d0, { radius: 2 });
spN.cox        = buildNPC(207, -75,  -Math.PI/2,  "We are an oar short. (E)",         0x3c5ca8, { radius: 2 });
spN.tennis     = buildNPC(182,  84,  -Math.PI/2,  "Could you run this over? (E)",     0xb0653c, { radius: 2 });
spN.cafe       = buildNPC(158,  20,  Math.PI,     "Refreshments for the coach? (E)",  0xd9a03c, { radius: 2 });

// Six restaurant-district owners and chefs, round the new north-east courtyard.
const rdN = {};
rdN.italian = buildNPC(36, 58,  Math.PI,      "Table for one? (E)",                0x3c8a48, { radius: 2 });
rdN.sushi   = buildNPC(60, 58,  Math.PI,      "Freshest catch in the valley. (E)", 0x2a2a2e, { radius: 2 });
rdN.chinese = buildNPC(40, 50,  Math.PI / 2,  "Lucky day for dumplings! (E)",      0xb03028, { radius: 2 });
rdN.indian  = buildNPC(56, 50, -Math.PI / 2,  "Careful, that curry has a kick. (E)", 0xd97a3c, { radius: 2 });
rdN.burger  = buildNPC(36, 42,  0,            "Best patty in the valley. (E)",     0x8a4a2a, { radius: 2 });
rdN.fish    = buildNPC(60, 42,  0,            "Chips wrapped fresh, mind the wind. (E)", 0x3c6ea0, { radius: 2 });
// Icon board beside each door, plus a themed interior prop and a second
// member of staff, so every restaurant reads at a glance from the courtyard.
function restaurantIcon(x, z, rotY, kind) {
  const T = houseTransform(x, z, rotY);
  const icon = makeFoodIcon(kind);
  const [ix, iz] = T.toWorld(2.3, 3.05);   // just proud of the front wall, not embedded in it
  icon.position.set(ix, 1.9, iz);
  icon.rotation.y = rotY;
  scene.add(icon);
}
restaurantIcon(36, 62, Math.PI,      'pizza');
restaurantIcon(60, 62, Math.PI,      'sushi');
restaurantIcon(36, 50, Math.PI / 2,  'dragon');
restaurantIcon(60, 50, -Math.PI / 2, 'curry');
restaurantIcon(36, 38, 0,            'burger');
restaurantIcon(60, 38, 0,            'fish');

// Trattoria Roma: wood-fired oven glowing at the back, and a second cook.
{
  const T = houseTransform(36, 62, Math.PI);
  const [ox, oz] = T.toWorld(-2.2, -1.5);
  const oven = new THREE.Group();
  fbox(oven, 1.3, 1.3, 1.0, mat.stoneD, 0, 0.65, 0);
  fbox(oven, 1.5, 0.2, 1.2, mat.stoneD, 0, 1.35, 0);
  const glow = fbox(oven, 0.7, 0.6, 0.1, mat.lamp, 0, 0.55, 0.46);
  glow.material = new THREE.MeshBasicMaterial({ color: 0xff8a30 });
  oven.position.set(ox, 0, oz);
  oven.rotation.y = Math.PI;
  scene.add(oven);
  const [nx, nz] = T.toWorld(2.2, -1.5);
  buildNPC(nx, nz, 0, "Fresh from the wood oven! (E)", 0xf2f2f0, { hairColor: 0x2a2a2a, radius: 2 });
}
// Sakura Sushi: a conveyor belt of coloured plates, and a second chef.
{
  const T = houseTransform(60, 62, Math.PI);
  const [bx, bz] = T.toWorld(-2.2, -1.5);
  const belt = new THREE.Group();
  fbox(belt, 2.4, 0.5, 0.6, mat.dark, 0, 0.25, 0);
  const plateCols = [0xd94848, 0x4878c8, 0x48a848, 0xe8c030];
  for (let i = 0; i < 4; i++) {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 12),
      new THREE.MeshLambertMaterial({ color: plateCols[i] }));
    plate.position.set(-0.9 + i * 0.6, 0.52, 0);
    belt.add(plate);
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 10), mat.white);
    roll.position.set(-0.9 + i * 0.6, 0.6, 0);
    belt.add(roll);
  }
  belt.position.set(bx, 0, bz);
  belt.rotation.y = Math.PI;
  scene.add(belt);
  const [nx, nz] = T.toWorld(2.2, -1.5);
  buildNPC(nx, nz, 0, "Omakase today, chef's choice! (E)", 0x2a2a2e, { hairColor: 0x1a1a1a, radius: 2 });
}
// Golden Dragon: a hanging red-and-gold lantern, and a second cook at the wok.
{
  const T = houseTransform(36, 50, Math.PI / 2);
  const [lx2, lz2] = T.toWorld(-2.2, -1.5);
  const lantern = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8),
    new THREE.MeshLambertMaterial({ color: 0xc03028 }));
  body.scale.y = 1.3; lantern.add(body);
  for (const cy of [-0.4, 0.4]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 8),
      new THREE.MeshLambertMaterial({ color: 0xd9a03c }));
    cap.position.y = cy; lantern.add(cap);
  }
  lantern.position.set(lx2, 1.95, lz2);
  scene.add(lantern);
  const [nx, nz] = T.toWorld(2.2, -1.5);
  buildNPC(nx, nz, -Math.PI / 2, "Wok's hot — sit anywhere! (E)", 0xb03028, { hairColor: 0x1a1a1a, radius: 2 });
}
// Taste of Delhi: a spice rack of little coloured jars, and a second cook.
{
  const T = houseTransform(60, 50, -Math.PI / 2);
  const [rx, rz] = T.toWorld(-2.2, -1.5);
  const rack = new THREE.Group();
  fbox(rack, 1.6, 0.06, 0.3, mat.woodD, 0, 0.9, 0);
  fbox(rack, 1.6, 0.06, 0.3, mat.woodD, 0, 1.3, 0);
  const spiceCols = [0xc87a1a, 0xd94a2a, 0xd9b93c, 0x8a6a34, 0xb03028, 0xe8a838];
  for (let i = 0; i < 6; i++) {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 8),
      new THREE.MeshLambertMaterial({ color: spiceCols[i] }));
    jar.position.set(-0.65 + i * 0.26, (i % 2 ? 1.34 : 0.94), 0);
    rack.add(jar);
  }
  rack.position.set(rx, 0, rz);
  rack.rotation.y = Math.PI / 2;
  scene.add(rack);
  const [nx, nz] = T.toWorld(2.2, -1.5);
  buildNPC(nx, nz, Math.PI / 2, "Mild, medium, or the fire special? (E)", 0xd97a3c, { hairColor: 0x1a1a1a, radius: 2 });
}
// Ranch House Burgers: a sizzling flat-top grill, and a second cook.
{
  const T = houseTransform(36, 38, 0);
  const [gx, gz] = T.toWorld(-2.2, -1.5);
  const grill = new THREE.Group();
  fbox(grill, 1.5, 0.8, 0.9, mat.metal, 0, 0.4, 0);
  fbox(grill, 1.6, 0.06, 1.0, mat.dark, 0, 0.83, 0);
  const pattyM = new THREE.MeshLambertMaterial({ color: 0x6a3a22 });
  for (const [px, pz] of [[-0.4, -0.15], [0, 0.2], [0.4, -0.1]]) {
    const patty = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 12), pattyM);
    patty.position.set(px, 0.89, pz);
    grill.add(patty);
  }
  grill.position.set(gx, 0, gz);
  scene.add(grill);
  const [nx, nz] = T.toWorld(2.2, -1.5);
  buildNPC(nx, nz, Math.PI, "Flipping fresh, hang tight! (E)", 0x8a4a2a, { hairColor: 0x3a2a1a, radius: 2 });
}
// The Catch: a fryer basket heaped with golden chips, and a second cook.
{
  const T = houseTransform(60, 38, 0);
  const [fx, fz] = T.toWorld(-2.2, -1.5);
  const fryer = new THREE.Group();
  fbox(fryer, 1.2, 0.7, 0.8, mat.metal, 0, 0.35, 0);
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.3, 0.3, 10),
    new THREE.MeshLambertMaterial({ color: 0xaaaaaa, wireframe: false }));
  basket.position.set(0, 0.85, 0);
  fryer.add(basket);
  const chipM = new THREE.MeshLambertMaterial({ color: 0xe8c030 });
  for (let i = 0; i < 6; i++) {
    const chip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.3), chipM);
    chip.position.set((Math.random() - 0.5) * 0.3, 1.02 + i * 0.02, (Math.random() - 0.5) * 0.3);
    chip.rotation.y = Math.random() * Math.PI;
    fryer.add(chip);
  }
  fryer.position.set(fx, 0, fz);
  scene.add(fryer);
  const [nx, nz] = T.toWorld(2.2, -1.5);
  buildNPC(nx, nz, Math.PI, "Battered to order! (E)", 0x3c6ea0, { hairColor: 0xd9d9d9, radius: 2 });
}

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
    n.marker.position.y = n.markerY || 2.95; // markerY: keep indoor markers under the ceiling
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
  n.bubble.position.y = 2.35;
  n.group.add(n.bubble);
}

// Old Maren — stands where the north lane meets the plaza
const maren = buildNPC(3, 8, Math.PI * 0.9, "Could you help me? (E)", 0xc8a028,
                       { hairColor: 0xd9d9d9, radius: 0 });

// Mum — in the kitchen of the player's teal house; the main story starts with her
const mum = buildNPC(-47.2, -32.2, 0, "Welcome home, love! (E)", 0xb03060,
                     { hairColor: 0x6a4a2a, radius: 0 });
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
    bubbleReady: 'He is over by the pitch. (E)', bubbleDone: 'Much obliged!' },
  { id: 'refresh', giver: spN.cafe, turnin: spN.coach, startReady: true, title: 'Refreshments Round',
    desc: 'The park café has a tray ready for the swimming coach, who has not eaten since dawn.',
    statusReady: 'Take the refreshments to the pool.',
    hand: 'tray', handOn: 'active', turninLabel: 'Press E to hand over the refreshments',
    bubbleReady: 'Straight to the pool, before it goes cold! (E)',
    bubbleDone: 'She will be glad of that.' },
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

function makeCatMesh(x, z) {
  const c = new THREE.Group();
  const fur = new THREE.MeshLambertMaterial({ color: 0xd9873c });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.17), fur);
  body.position.y = 0.16; body.castShadow = true; c.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), fur);
  head.position.set(0.24, 0.28, 0); c.add(head);
  for (const ez of [-0.05, 0.05]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.07, 4), fur);
    ear.position.set(0.24, 0.4, ez); c.add(ear);
  }
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.045, 0.045), fur);
  tail.position.set(-0.32, 0.28, 0); tail.rotation.z = 0.55; c.add(tail);
  c.position.set(x, 0, z);
  return c;
}
function makeAppleMesh() {
  const g = new THREE.Group();
  const a = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshLambertMaterial({ color: 0xd93030 }));
  a.position.y = 0.09; a.castShadow = true; g.add(a);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 5), mat.woodD);
  stem.position.y = 0.19; g.add(stem);
  return g;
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
  return g;
}
function makeLogMesh() {
  const l = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.6, 8), mat.wood);
  l.rotation.z = Math.PI / 2;
  l.rotation.y = Math.random() * Math.PI;
  l.position.y = 0.09;
  l.castShadow = true;
  const g = new THREE.Group(); g.add(l);
  return g;
}
function makeBoatMesh() {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.14), mat.woodL);
  hull.position.y = 0.06; hull.castShadow = true; g.add(hull);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 6), mat.woodD);
  mast.position.y = 0.22; g.add(mast);
  const sail = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.17, 4), mat.white);
  sail.position.y = 0.26; g.add(sail);
  return g;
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

function makeScissorsMesh() {
  const g = new THREE.Group();
  for (const r of [0.5, -0.5]) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.015, 0.035), mat.metal);
    blade.rotation.y = r;
    blade.position.y = 0.02;
    g.add(blade);
  }
  return g;
}
function makePurseMesh() {
  const g = new THREE.Group();
  const bag = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mat.woodD);
  bag.position.y = 0.1; bag.scale.y = 0.85; g.add(bag);
  const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5),
                               new THREE.MeshLambertMaterial({ color: 0xd9b93c }));
  clasp.position.y = 0.21; g.add(clasp);
  return g;
}
function makeRockMesh() {
  const r = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 0),
                           new THREE.MeshLambertMaterial({ color: 0x77787c }));
  r.position.y = 0.16;
  r.rotation.set(Math.random(), Math.random() * 3, 0);
  r.castShadow = true;
  const g = new THREE.Group(); g.add(r);
  return g;
}
function makeWeedMesh() {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.4, 4),
                                 new THREE.MeshLambertMaterial({ color: 0x7aa03c }));
    blade.position.set((i - 1) * 0.07, 0.2, (i % 2) * 0.06);
    blade.rotation.z = (i - 1) * 0.3;
    g.add(blade);
  }
  return g;
}
const petalMats = [0xe873a8, 0xe8d84a, 0x9a6ae8, 0xf0f0f0].map(c => new THREE.MeshLambertMaterial({ color: c }));
function makeFlowerMesh() {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.32, 5), mat.leaf2);
  stem.position.y = 0.16; g.add(stem);
  const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.07, 7, 6),
                               petalMats[Math.floor(Math.random() * petalMats.length)]);
  bloom.position.y = 0.34; g.add(bloom);
  return g;
}

addPoint('scissors', 48, -5.5, 2, 'Press E to pick up the scissors', 'Scissors', makeScissorsMesh());
addPoint('purse', 56, 4, 2, 'Press E to pick up the purse', 'Purse', makePurseMesh());
addPoint('ore', 70, -16, 2, 'Press E to collect the ore', 'Iron ore', makeRockMesh());
addPoint('ore', 68, 12, 2, 'Press E to collect the ore', 'Iron ore', makeRockMesh());
addPoint('ore', 86, -13, 2, 'Press E to collect the ore', 'Iron ore', makeRockMesh());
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
function makeTomatoMesh() {
  const g = new THREE.Group();
  const t = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6),
                           new THREE.MeshLambertMaterial({ color: 0xd93838 }));
  t.position.y = 0.09; t.castShadow = true; g.add(t);
  const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.05, 5), mat.leaf2);
  leaf.position.y = 0.17; g.add(leaf);
  return g;
}
function makeCookieTinMesh() {
  const g = new THREE.Group();
  const tin = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.14, 12),
                             new THREE.MeshLambertMaterial({ color: 0xd94848 }));
  tin.position.y = 0.07; tin.castShadow = true; g.add(tin);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.02, 12),
                             new THREE.MeshLambertMaterial({ color: 0xd9b93c }));
  lid.position.y = 0.15; g.add(lid);
  return g;
}
function makeSpiceJarMesh() {
  const g = new THREE.Group();
  const jarColors = [0xc87a1a, 0xd94a2a, 0xd9b93c, 0x8a6a34];
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.14, 10), mat.glassC);
  jar.position.y = 0.08; g.add(jar);
  const spice = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 10),
                               new THREE.MeshLambertMaterial({ color: jarColors[Math.floor(Math.random() * 4)] }));
  spice.position.y = 0.06; g.add(spice);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 10), mat.metal);
  lid.position.y = 0.165; g.add(lid);
  return g;
}
function makeChipWrapMesh() {
  const g = new THREE.Group();
  const wrap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.16, 5, 1, true),
                              new THREE.MeshLambertMaterial({ color: 0xe8e0c8, side: THREE.DoubleSide }));
  wrap.rotation.x = Math.PI;
  wrap.position.y = 0.08;
  wrap.rotation.z = Math.random() * 0.6;
  g.add(wrap);
  return g;
}
addPoint('dough', 44, 58, 2, 'Press E to pick up the tomato', 'Tomato', makeTomatoMesh());
addPoint('dough', 52, 46, 2, 'Press E to pick up the tomato', 'Tomato', makeTomatoMesh());
addPoint('dough', 48, 60, 2, 'Press E to pick up the tomato', 'Tomato', makeTomatoMesh());
addPoint('fortune', 66, 50, 2, 'Press E to pick up the cookie tin', 'Fortune cookie tin', makeCookieTinMesh());
addPoint('spices', 32, 46, 2, 'Press E to pick up the spice jar', 'Spice jar', makeSpiceJarMesh());
addPoint('spices', 67, 60, 2, 'Press E to pick up the spice jar', 'Spice jar', makeSpiceJarMesh());
addPoint('spices', 42, 64, 2, 'Press E to pick up the spice jar', 'Spice jar', makeSpiceJarMesh());
addPoint('spices', 48, 33, 2, 'Press E to pick up the spice jar', 'Spice jar', makeSpiceJarMesh());
addPoint('chipwrap', 34, 42, 2, 'Press E to pick up the chip wrap', 'Chip wrap', makeChipWrapMesh());
addPoint('chipwrap', 48, 66, 2, 'Press E to pick up the chip wrap', 'Chip wrap', makeChipWrapMesh());
addPoint('chipwrap', 67, 46, 2, 'Press E to pick up the chip wrap', 'Chip wrap', makeChipWrapMesh());
addPoint('chipwrap', 48, 28, 2, 'Press E to pick up the chip wrap', 'Chip wrap', makeChipWrapMesh());
addPoint('chipwrap', 37, 34, 2, 'Press E to pick up the chip wrap', 'Chip wrap', makeChipWrapMesh());

// ---- Sports-park side-quest items ----
// Little props scattered round each venue; picking one up ticks its quest along.
function makeBucketProp() {
  const g = new THREE.Group();
  const pail = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.3, 10), mat.metal);
  pail.position.y = 0.15;
  g.add(pail);
  const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 10),
                              new THREE.MeshLambertMaterial({ color: 0xc8a45c }));
  feed.position.y = 0.29;
  g.add(feed);
  return g;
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
  return g;
}
function makeBlockProp() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.34), mat.metal);
  base.position.y = 0.03;
  g.add(base);
  for (const bx of [-0.1, 0.12]) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.3),
                               new THREE.MeshLambertMaterial({ color: 0x2a5ca8 }));
    pad.position.set(bx, 0.13, 0);
    pad.rotation.z = -0.5;
    g.add(pad);
  }
  return g;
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
  return g;
}
function makeArrowProp() {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.8, 6), mat.woodL);
  shaft.rotation.z = Math.PI / 2.6;
  shaft.position.y = 0.3;
  g.add(shaft);
  const fletch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.02),
                                new THREE.MeshLambertMaterial({ color: 0xd94848 }));
  fletch.position.set(-0.3, 0.6, 0);
  g.add(fletch);
  return g;
}
function makeGolfBallProp() {
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8),
                           new THREE.MeshLambertMaterial({ color: 0xf2f2f0 }));
  b.position.y = 0.14;
  const g = new THREE.Group();
  g.add(b);
  return g;
}
function makeOarProp() {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 6), mat.woodL);
  shaft.rotation.z = Math.PI / 2;
  shaft.position.y = 0.12;
  g.add(shaft);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.24), mat.woodD);
  blade.position.set(1.4, 0.12, 0);
  g.add(blade);
  return g;
}
// feed buckets round the stable yard
for (const [px, pz] of [[100, -29], [120, -29], [110, -43.5], [124, -40]])
  addPoint('muckout', px, pz, 2, 'Press E to pick up the feed bucket', 'Feed bucket', makeBucketProp());
// furlong markers on the racecourse turf
for (const [px, pz] of [[96, -88], [120, -70], [144, -88]])
  addPoint('gallops', px, pz, 3.5, 'Press E to check the furlong marker', 'Marker checked', makeFlagProp());
// corner flags at the football pitch
for (const [px, pz] of [[167, 20], [217, 20], [167, 52], [217, 52]])
  addPoint('pitchmark', px, pz, 2.5, 'Press E to plant the corner flag', 'Corner flag', makeFlagProp());
// starting blocks in the outside lanes of the athletics track
for (const [px, pz] of [[118, 20.5], [118, 57.5], [96, 39], [140, 39]])
  addPoint('blocks', px, pz, 2.5, 'Press E to set the starting blocks', 'Blocks set', makeBlockProp());
// goggles round the pool deck
for (const [px, pz] of [[168, -37], [192, -37], [192, -23]])
  addPoint('goggles', px, pz, 2, 'Press E to pick up the goggles', 'Goggles', makeGogglesProp());
// stray arrows down the archery field
for (const [px, pz] of [[172, -44], [180, -55], [188, -46], [196, -53], [166, -54]])
  addPoint('strays', px, pz, 2, 'Press E to pick up the arrow', 'Stray arrow', makeArrowProp());
// golf balls in the rough
for (const [px, pz] of [[100, 82], [116, 96], [134, 112], [104, 128]])
  addPoint('rough', px, pz, 2, 'Press E to pick up the golf ball', 'Golf ball', makeGolfBallProp());
// oars along the lake bank
for (const [px, pz] of [[206, -78], [206, -98], [178, -112]])
  addPoint('oars', px, pz, 2.5, 'Press E to pick up the oar', 'Oar', makeOarProp());

// The watchfire on the summit of the boulder hill: an unlit pyre until you climb
// up and light it, then a beacon you can see across the valley.
const watchfire = new THREE.Group();
{
  for (let i = 0; i < 7; i++) {          // stacked logs
    const a = (i / 7) * Math.PI;
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.5, 6), mat.woodD);
    log.position.set(Math.cos(a) * 0.28, 0.5 + (i % 2) * 0.22, Math.sin(a) * 0.28);
    log.rotation.set(Math.cos(a) * 0.5, a, 0.35 + Math.sin(a) * 0.3);
    log.castShadow = true;
    watchfire.add(log);
  }
  const flame = new THREE.Group();
  for (const [fy, fr, fc] of [[0.95, 0.5, 0xff9a2a], [1.35, 0.34, 0xffd452], [1.7, 0.2, 0xfff0a8]]) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(fr, fr * 2.4, 8),
                             new THREE.MeshBasicMaterial({ color: fc }));
    f.position.y = fy;
    flame.add(f);
  }
  flame.visible = false;
  watchfire.userData.flame = flame;
  watchfire.add(flame);
  const glow = new THREE.PointLight(0xffb040, 0, 26, 2);
  glow.position.y = 1.4;
  watchfire.userData.glow = glow;
  watchfire.add(glow);
  watchfire.position.set(HILL.x, HILL.height, HILL.z);
  scene.add(watchfire);
  addObstacle(HILL.x, HILL.z, 0.5, 0.5, HILL.height, HILL.height + 1.2);
}
function lightWatchfire() {
  watchfire.userData.flame.visible = true;
  watchfire.userData.glow.intensity = 5;
}
addPoint('watchfire', HILL.x, HILL.z, 3.2, 'Press E to light the founder\'s watchfire', null, null,
  q => { lightWatchfire(); setReady(q); }).minY = HILL.height - 0.6;

// ---- Main-story points ----
// your old room in the loft (minY keeps it from triggering on the floors below)
addPoint('homecoming', -46.6, -30, 2.6, 'Press E to look around your old room', null, null,
  q => { toast('Dusty trophies, the old ping-pong table... good to be back.'); setReady(q); }).minY = 5;
addPoint('lantern', 0, 0, 3.4, 'Press E to haul the old lantern up', 'Lantern', null);
addPoint('forge', 81, 11, 2, 'Press E to collect the ore', 'Iron ore', makeRockMesh());
addPoint('forge', 78, 14, 2, 'Press E to collect the ore', 'Iron ore', makeRockMesh());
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
  scene.add(glow);
}

// The festival is lit, the village is out — and so is the man at the back of
// the crowd, who has been away twelve years. His story starts here (see dad.js).
function festivalCrowd() { if (typeof dadArrive === 'function') dadArrive(); }

// ================= Main story, part two =================
function makeCrateMesh() {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.55), mat.wood);
  box.position.y = 0.225; box.castShadow = true; g.add(box);
  for (const py of [0.06, 0.4]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 0.58), mat.woodD);
    band.position.y = py; g.add(band);
  }
  return g;
}
function makeChestMesh() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.3, 0.4), mat.woodD);
  base.position.y = 0.15; base.castShadow = true; g.add(base);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.42), mat.wood);
  lid.position.y = 0.36; g.add(lid);
  const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.03), mat.metal);
  clasp.position.set(0, 0.28, 0.21); g.add(clasp);
  return g;
}
function makeShardMesh() {
  const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0),
                           new THREE.MeshLambertMaterial({ color: 0x9a9a90 }));
  s.position.y = 0.15;
  s.scale.y = 0.6;
  s.rotation.set(Math.random(), Math.random() * 3, 0);
  s.castShadow = true;
  const g = new THREE.Group(); g.add(s);
  return g;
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
  addPoint('timber', lx, lz, 2, 'Press E to gather the log', 'Log', makeLogMesh());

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
  printed.rotation.y = Math.PI;       // facing the pavement the player pins it from
  g.add(printed);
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
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.52),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), side: THREE.DoubleSide }));
  banner.position.set(0, 1.65, 2.1);
  scene.add(banner);
  for (const bx of [-0.72, 0.72]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.95, 0.07), mat.woodD);
    post.position.set(bx, 0.975, 2.1);
    scene.add(post);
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
  const hedgeMat = new THREE.MeshLambertMaterial({ color: 0x2e6b30 });
  const CELL = 2, X0 = 38, Z0 = -36; // north-west corner; entrance faces the village
  for (let r = 0; r < rows.length; r++) {
    let run = -1;
    for (let col = 0; col <= rows[r].length; col++) {
      const isHedge = col < rows[r].length && rows[r][col] === '#';
      if (isHedge && run < 0) run = col;
      if (!isHedge && run >= 0) {
        const len = col - run;
        const hx = X0 + (run + len / 2) * CELL, hz = Z0 - (r + 0.5) * CELL;
        const hedge = new THREE.Mesh(new THREE.BoxGeometry(len * CELL, 2.4, CELL), hedgeMat);
        hedge.position.set(hx, 1.2, hz);
        hedge.castShadow = hedge.receiveShadow = true;
        scene.add(hedge);
        addObstacle(hx, hz, len * CELL / 2, CELL / 2, 0, 2.4);
        run = -1;
      }
    }
  }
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
addPoint('shards', 49, -43, 1.8, 'Press E to dig out the stone piece', 'Statue piece', makeShardMesh());
addPoint('shards', 81.5, 7.5, 2, 'Press E to lift the stone piece', 'Statue piece', makeShardMesh());
addPoint('shards', 44.5, 5.5, 1.8, 'Press E to pull the piece from the scrap', 'Statue piece', makeShardMesh());
addPoint('shards', 1.5, -56.8, 1.8, 'Press E to pry up the porch board', 'Statue piece', makeShardMesh());
addPoint('shards', -44.5, -30, 2, 'Press E to open the dusty box', 'Statue piece', makeShardMesh(), undefined, 5.9).minY = 5;

// -- Quest: raise the founder (assembly on the market plinth) --
const statuePieces = [];
let statuePlaced = 0;
{
  const plinthG = new THREE.Group();
  const stoneMat = new THREE.MeshLambertMaterial({ color: 0x8d8d85 });
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.7, 1.35), stoneMat);
  plinth.position.y = 0.35; plinth.castShadow = true; plinthG.add(plinth);
  const mk = (geo, x, y, z) => {
    const m = new THREE.Mesh(geo, stoneMat);
    m.position.set(x, y, z); m.castShadow = true; m.visible = false;
    plinthG.add(m);
    return m;
  };
  statuePieces.push(mk(new THREE.BoxGeometry(1.0, 0.35, 1.0), 0, 0.875, 0));          // base
  statuePieces.push(mk(new THREE.BoxGeometry(0.5, 0.7, 0.38), 0, 1.4, 0));            // legs
  statuePieces.push(mk(new THREE.BoxGeometry(0.68, 0.75, 0.45), 0, 2.13, 0));         // torso
  statuePieces.push(mk(new THREE.SphereGeometry(0.23, 10, 8), 0, 2.72, 0));           // head
  const arm = new THREE.Group();
  const armBox = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.16), stoneMat);
  armBox.position.set(0.55, 2.38, 0); armBox.castShadow = true; arm.add(armBox);
  const armLamp = makeLanternMesh(0.8);
  armLamp.position.set(0.82, 2.0, 0); arm.add(armLamp);
  arm.visible = false;
  plinthG.add(arm);
  statuePieces.push(arm);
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
  sbMsgEl.textContent = `The ${statueOrder[i]} settles into place (${statuePlaced}/${statueOrder.length}).`;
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
  const box = (x, y, w, h) => c.fillRect(75 - w / 2 + x, 210 - y - h, w, h);
  const outline = (x, y, w, h) => c.strokeRect(75 - w / 2 + x, 210 - y - h, w, h);
  c.fillStyle = '#8d8d85';
  box(0, 0, 54, 28); // the plinth is always there
  const parts = [
    [0, 28, 40, 14], [0, 42, 20, 28], [0, 70, 27, 30], [0, 100, 18, 18], [22, 88, 22, 7],
  ];
  for (let i = 0; i < parts.length; i++) {
    const [x, y, w, h] = parts[i];
    if (statuePieces[i].visible) { c.fillStyle = '#c8c8bc'; box(x, y, w, h); }
    else if (i === sbSel()) {
      c.strokeStyle = '#ffd98a';
      c.setLineDash([3, 3]);
      outline(x, y, w, h);
      c.setLineDash([]);
    }
  }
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
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.014, 6, 14), mat.metal);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.09;
  bucket.add(rim);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.02, 12), mat.dark);
  inner.position.y = 0.075;
  bucket.add(inner);
  const waterTop = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.02, 12), mat.water);
  waterTop.position.y = 0.08;
  waterTop.visible = false;
  waterTop.name = 'water'; // named so remote copies of the bucket can be filled too
  bucket.add(waterTop);
  bucket.userData.water = waterTop;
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
const breadHand = new THREE.Group();
{
  const loaf = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.11, 0.13), new THREE.MeshLambertMaterial({ color: 0xc08040 }));
  breadHand.add(loaf);
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.1), new THREE.MeshLambertMaterial({ color: 0xd9a060 }));
  top.position.y = 0.07;
  breadHand.add(top);
}
handItem(breadHand, -0.36, -0.42, -0.7, -0.08);
const flowersHand = new THREE.Group();
{
  const wrap = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 8),
                              new THREE.MeshLambertMaterial({ color: 0xe8dcc0 }));
  wrap.position.y = -0.02;
  flowersHand.add(wrap);
  for (const [sx, sz, sy] of [[0, 0, 0.14], [-0.04, 0.02, 0.11], [0.04, -0.02, 0.12], [0.02, 0.04, 0.1]]) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.14, 5), mat.leaf2);
    stem.position.set(sx, sy - 0.02, sz);
    flowersHand.add(stem);
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.05, 7, 6),
                                 petalMats[Math.floor(Math.random() * petalMats.length)]);
    bloom.position.set(sx, sy + 0.06, sz);
    flowersHand.add(bloom);
  }
}
handItem(flowersHand, -0.32, -0.4, -0.68, -0.06);
const letterHand = new THREE.Group();
{
  const paper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.012, 0.13), mat.white);
  letterHand.add(paper);
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.014, 8), new THREE.MeshLambertMaterial({ color: 0xa82828 }));
  seal.position.y = 0.012;
  letterHand.add(seal);
}
handItem(letterHand, -0.2, -0.36, -0.6, 0.1);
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
handItem(basketHand, -0.3, -0.46, -0.72);
const mugHand = new THREE.Group();
{
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.12, 10), new THREE.MeshLambertMaterial({ color: 0xc8b088 }));
  mugHand.add(cup);
  const foam = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.02, 10), mat.white);
  foam.position.y = 0.07;
  mugHand.add(foam);
}
handItem(mugHand, 0.18, -0.38, -0.62);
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
handItem(cakeHand, 0.02, -0.44, -0.78);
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
  return g;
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
handItem(scrollHand, -0.24, -0.38, -0.6);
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
handItem(trayHand, 0.04, -0.5, -0.72);
// A sushi platter — a lacquered board with rolls and a dab of wasabi, so the
// staff-party delivery is not just another café tray.
const sushiHand = new THREE.Group();
{
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.025, 0.28),
                               new THREE.MeshLambertMaterial({ color: 0x2a1e14 }));
  sushiHand.add(board);
  const riceM = new THREE.MeshLambertMaterial({ color: 0xf2ede0 });
  const nariM = new THREE.MeshLambertMaterial({ color: 0x2a3a24 });
  const rollSpots = [[-0.13, -0.07], [0, -0.07], [0.13, -0.07], [-0.065, 0.03], [0.065, 0.03]];
  for (const [rx, rz] of rollSpots) {   // maki rolls: rice cylinder wrapped in a nori band
    const rice = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.05, 10), riceM);
    rice.position.set(rx, 0.038, rz);
    sushiHand.add(rice);
    const nori = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.043, 0.05, 10, 1, true), nariM);
    nori.position.set(rx, 0.038, rz);
    nori.rotation.y = rx * 3;
    sushiHand.add(nori);
    const topM = new THREE.MeshLambertMaterial({ color: rx > 0.1 || rx < -0.1 ? 0xd9503c : 0xe89840 });
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 10), topM);
    top.position.set(rx, 0.066, rz);
    sushiHand.add(top);
  }
  const gari = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 5), new THREE.MeshLambertMaterial({ color: 0xf0c8d0 }));
  gari.scale.set(1, 0.35, 0.7);
  gari.position.set(0.17, 0.02, 0.09);
  sushiHand.add(gari);
  const wasabi = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.03, 8), new THREE.MeshLambertMaterial({ color: 0x8ac83c }));
  wasabi.position.set(-0.17, 0.03, 0.09);
  sushiHand.add(wasabi);
}
handItem(sushiHand, 0.02, -0.48, -0.74);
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
  return racketHand;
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
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.3, 7), mat.metal);
  head.rotation.x = Math.PI / 2;
  head.position.z = len / 2 + 0.13;
  g.add(head);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.22, 8),
                              new THREE.MeshLambertMaterial({ color: 0x6a4a2a }));
  grip.rotation.x = Math.PI / 2;
  grip.position.z = -0.05;
  g.add(grip);
  return g;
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
const SPARE_GAP = { letter: 0.12 };   // clear of a second loaf as well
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
    const step = (size.x + (SPARE_GAP[key] || 0.03)) * (hands[key].position.x > 0 ? -1 : 1);
    spare.position.copy(hands[key].position);
    spare.position.x += step * (list.length + 1);
    list.push(spare);
    hands[key].parent.add(spare);
  }
}

// ---- Quest state helpers ----
const greeted = new Set();

function updateMarkers() {
  const want = new Map();
  for (const q of quests) {
    if (q.state === 'ready') want.set(q.turnin, '?');
    else if (questAvailable(q) && !want.has(q.giver)) want.set(q.giver, q.main ? '!!' : '!');
  }
  for (const n of npcs) {
    const sym = want.get(n) || null;
    if (n.markerSym === sym) continue;
    n.markerSym = sym;
    setMarker(n, sym && sym[0], sym === '?' ? '#a8d8ff' : sym === '!!' ? '#ff4040' : '#ffd435');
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
let questsOpen = false;

function toast(msg) {
  if (spLoading) return;   // replaying a save is not news
  toastEl.textContent = touchWords(String(msg));
  toastEl.style.opacity = 1;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.style.opacity = 0; }, 2800);
}

function renderQuests() {
  const el = document.getElementById('questList');
  const started = quests.filter(q => q.state !== 'none');
  if (!started.length) {
    el.innerHTML = '<p class="empty">No quests yet — Mum is waiting at home, and villagers with a <span class="mark">!</span> could use your help.</p>'
                 + (net.mode ? mpQuestHTML() : '');
    return;
  }
  const order = { active: 0, ready: 0, done: 1 };
  const card = q => {
    let status;
    if (q.state === 'done') status = 'Completed ✓';
    else if (q.state === 'ready') status = q.statusReady;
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
    return `<div class="quest${q.state === 'done' ? ' done' : ''}"><h3>${q.title}</h3>` +
           `<p>${q.desc}</p>${extra}<p class="status">${status}</p></div>`;
  };
  const bySt = (a, b) => order[a.state] - order[b.state];
  const main = started.filter(q => q.main).sort(bySt);
  const side = started.filter(q => !q.main).sort(bySt);
  let html = '';
  if (main.length) html += '<p class="sect">Main story</p>' + main.map(card).join('');
  if (side.length) html += '<p class="sect">Side quests</p>' + side.map(card).join('');
  const nextMain = quests.find(q => q.main && questAvailable(q));
  if (nextMain)
    html += `<p class="empty">${nextMain.nudge || 'Mum has something for you at home.'}</p>`;
  const left = quests.filter(q => !q.main && q.state === 'none').length;
  if (left) html += `<p class="empty">${left} more villager${left > 1 ? 's' : ''} with a <span class="mark">!</span> could use your help.</p>`;
  if (net.mode) html += mpQuestHTML();
  el.innerHTML = html;
}

function nearestInteract() {
  // riding, rowing or swimming takes over the E key entirely
  if (horse || rowing || swimming) {
    let only = null;
    sportsInteract((x, z, r, label, fn) => { if (!only) only = { d: 0, label, fn }; }, true);
    return only;
  }
  if (driving) {
    return { d: 0, label: 'Press E to park and get out', fn: () => {
      playerCar.speed = 0;
      driving = false;
      const [ex, ez] = exitSpot(playerCar.x, playerCar.z, playerCar.yaw);
      pos.set(ex, PLAYER.height, ez);
      vel.y = 0;
      freeMyCar(); // the car stays parked here — anyone may take it now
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
        const p = ringPos(riding.route, riding.s);
        pos.x = p.x + p.dz * -5.2;
        pos.z = p.z - p.dx * -5.2;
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
  // pull: how much nearer a spot counts, so a quest step beats small talk
  function cand(x, z, r, label, fn, pull = 0) {
    const d = Math.hypot(pos.x - x, pos.z - z);
    if (d < r && (!best || d - pull < best.d)) best = { d: d - pull, label, fn };
  }
  // NPCs stand at ground level — no talking to them through an upstairs floor
  const feet = pos.y - PLAYER.height;
  const grounded = feet < 1.6;
  // riddle clues: ask the three keepers while the riddle quest is active
  if (grounded && questById('riddle').state === 'active') {
    for (const [n, line] of riddleClueNPCs) {
      if (riddleHeard.has(n)) continue;
      cand(n.group.position.x, n.group.position.z, 2.6,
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
    if (p.taken || inFixture) continue;
    // high points need the player up there; ground points can't be grabbed from upstairs
    if (p.minY !== undefined ? feet < p.minY : feet > 2.0) continue;
    const q = questById(p.questId);
    if (q.state === 'active' && pointLive(p, q)) cand(p.x, p.z, p.r, p.label, () => collectPoint(p, q), 2);
  }
  // his three keepers, the strongbox pick, and the rest of the sports-park story
  if (typeof dadInteract === 'function') dadInteract(cand, grounded);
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
      if (c.driver) return;
      // a car parked in the garage can't be grabbed through its walls: you
      // must stand inside the garage or on the apron in front of the opening
      const carInGarage = c.x > -41.6 && c.x < -36.9 && c.z > -33.2 && c.z < -27;
      if (carInGarage && !inGarageBay(pos.x, pos.z)) return;
      cand(c.x, c.z, 2.8, `Press E to drive the ${CAR_TYPES[c.type].name}`, () => claimCar(i));
    });
  return best;
}

function doInteract() {
  // held the same way movement is: the quickest reader in the lobby could
  // otherwise putt, loose an arrow or take a jump while the rest are still
  // stood at the ready-up screen, or during the 3-2-1 itself
  if (typeof competitionCountdown === 'function' && competitionCountdown()) return;
  const it = nearestInteract();
  if (it) it.fn();
}

updateMarkers();

addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') return; // typing in a text field
  if (e.code === 'KeyQ' && !e.repeat) {
    questsOpen = !questsOpen;
    questPanel.style.display = questsOpen ? 'block' : 'none';
    renderQuests();
  }
  if (e.code === 'KeyE' && !e.repeat && document.pointerLockElement === renderer.domElement) {
    doInteract();
  }
});

// Circle-vs-obstacle test used by NPC wandering
function npcBlocked(x, z) {
  for (const o of obstacles) {
    if (o.minY > 1.5) continue; // above NPC height
    const nx = Math.max(o.minX, Math.min(x, o.maxX));
    const nz = Math.max(o.minZ, Math.min(z, o.maxZ));
    const dx = x - nx, dz = z - nz;
    if (dx * dx + dz * dz < 0.36 * 0.36) return true;
  }
  return false;
}

function updateNPCs(dt, t) {
  for (const n of npcs) {
    if (n.raceHidden) continue;                 // off the course for a fixture, so it stays put
    const g = n.group;
    const dxp = pos.x - g.position.x;
    const dzp = pos.z - g.position.z;
    const dist = Math.hypot(dxp, dzp);
    // during a minigame NPCs keep quiet — no bubbles, no stopping to chat
    const playerNear = !mg && dist < 5 && Math.abs(pos.y - PLAYER.height) < 2;

    // Bubble fade + float
    const target = playerNear ? 1 : 0;
    n.bubble.material.opacity += (target - n.bubble.material.opacity) * Math.min(1, dt * 8);
    n.bubble.position.y = 2.35 + Math.sin(t * 2 + n.bobPhase) * 0.05;
    if (n.marker) {
      n.marker.visible = !mg; // quest/turn-in markers hidden during minigames too
      n.marker.position.y = (n.markerY || 2.95) + Math.sin(t * 3 + n.bobPhase) * 0.1;
    }

    let walking = false;
    let wantRot = g.rotation.y;

    if (playerNear) {
      // Stop and face the player
      n.target = null;
      n.waitT = 0.8 + Math.random();
      wantRot = Math.atan2(dxp, dzp);
    } else if (n.radius > 0) {
      if (!n.target) {
        n.waitT -= dt;
        if (n.waitT <= 0) {
          for (let tries = 0; tries < 8; tries++) {
            const a = Math.random() * Math.PI * 2;
            const r = 0.8 + Math.random() * n.radius;
            const tx = n.home.x + Math.cos(a) * r;
            const tz = n.home.z + Math.sin(a) * r;
            if (!npcBlocked(tx, tz)) { n.target = { x: tx, z: tz }; break; }
          }
          if (!n.target) n.waitT = 2;
        }
      } else {
        const dx = n.target.x - g.position.x;
        const dz = n.target.z - g.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.15) {
          n.target = null;
          n.waitT = 2 + Math.random() * 4;
          wantRot = n.homeRot;
        } else {
          const step = Math.min(d, 1.3 * dt);
          const nx = g.position.x + (dx / d) * step;
          const nz = g.position.z + (dz / d) * step;
          if (npcBlocked(nx, nz)) {
            n.target = null;
            n.waitT = 1 + Math.random() * 2;
          } else {
            g.position.x = nx;
            g.position.z = nz;
            walking = true;
            wantRot = Math.atan2(dx, dz);
          }
        }
      }
      if (!n.target && !playerNear && n.waitT > 1.5) wantRot = n.homeRot;
    }

    // Stand on top of walkable platforms (the festival stage) instead of sinking
    // into them — same rule the player uses, eased so the step up isn't a pop.
    const standY = groundHeightAt(g.position.x, g.position.z, g.position.y);
    g.position.y += (standY - g.position.y) * Math.min(1, dt * 10);

    // Smooth turn
    let diff = wantRot - g.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    g.rotation.y += diff * Math.min(1, dt * 5);

    // Walk cycle: swing legs and arms
    n.walkAmt += ((walking ? 1 : 0) - n.walkAmt) * Math.min(1, dt * 8);
    if (n.walkAmt > 0.01) {
      n.walkPhase += dt * 9;
      const s = Math.sin(n.walkPhase) * 0.55 * n.walkAmt;
      n.legs[0].rotation.x = s;
      n.legs[1].rotation.x = -s;
      n.arms[0].rotation.x = -s * 0.7;
      n.arms[1].rotation.x = s * 0.7;
    } else {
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
      quests: quests.map(q => ({ id: q.id, state: q.state, progress: q.progress, stage: q.stage || 0 })),
      points: points.map((p, i) => (p.taken ? i : -1)).filter(i => i >= 0),
      greeted: [...greeted].map(n => npcs.indexOf(n)).filter(i => i >= 0),
      riddle: riddleClueNPCs.map(([n], i) => (riddleHeard.has(n) ? i : -1)).filter(i => i >= 0),
      where: lastFoot,
      lampProg,
      statue: statuePieces.map(m => m.visible),
      flags: {
        water: bucket.userData.water.visible,
        watchfire: watchfire.userData.flame.visible,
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
  const w = s.where;
  if (w && isFinite(w.x) && isFinite(w.z)) {
    let wx = w.x, wz = w.z;
    if (spotBlocked(wx, wz)) [wx, wz] = exitSpot(w.x, w.z, w.yaw || 0);
    pos.set(wx, groundHeightAt(wx, wz, w.y - PLAYER.height) + PLAYER.height, wz);
    if (isFinite(w.yaw)) yaw = w.yaw;
    lastFoot = { x: pos.x, y: pos.y, z: pos.z, yaw };
  }

  lampProg = s.lampProg || 0;
  (s.statue || []).forEach((on, i) => { if (on && statuePieces[i]) statuePieces[i].visible = true; });
  statuePlaced = (s.statue || []).filter(Boolean).length;

  const f = s.flags || {};
  if (f.water) bucket.userData.water.visible = true;
  if (f.watchfire) lightWatchfire();
  if (f.wellLantern) wellLantern.visible = true;

  // what you are carrying, and what the villagers have to say, both follow from
  // the quest states rather than being saved separately
  for (const q of quests) {
    if (q.hand && q.handOn !== 'stage' && (q.state === 'ready' || (q.handOn === 'active' && q.state === 'active')))
      carry(q.hand, q.id);
    if (q.state === 'done' && q.bubbleDone) setBubble(q.turnin, q.bubbleDone);
    else if (q.state === 'ready' && q.bubbleReady) setBubble(q.turnin, q.bubbleReady);
    else if (q.state === 'active' && q.bubbleActive) setBubble(q.giver, q.bubbleActive);
  }

  if (wellLantern.visible) putDown('lantern', 'festival');   // already hung on the well
  dadRestore();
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
