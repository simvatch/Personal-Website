// boutique.js — The Outfit Shop, between Trattoria Roma and Sakura Sushi
// Part of Na Selo. Files share one global scope and load in order (see index.html).
// The outfits are in outfits.js; the menu and the mirror are in multiplayer.js.
'use strict';

const BOUTIQUE = { x: 48, z: 62.5 };
{
  const rose = tone(0xe58aa6), cream = tone(0xfdf3e6), gold = tone(0xe0b050), wood = tone(0x9a6a44), dark = tone(0x5a3a2a), mint = tone(0xa8d8c8), blush = tone(0xf9dcdc);
  const w = 10, d = 7, h = 3.3;
  buildHouse(BOUTIQUE.x, BOUTIQUE.z, Math.PI, w, d, h, new THREE.MeshLambertMaterial({ color: 0xf4e4dc }), new THREE.MeshLambertMaterial({ color: 0xb8506e }), null, 'THE OUTFIT SHOP');
  const R = fitRoom(BOUTIQUE.x, BOUTIQUE.z, Math.PI, w, d, h, { floor: (c, W, H) => {       // parquet
    c.fillStyle = '#d2a878'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) {
      c.fillStyle = ['#d8b084', '#caa06c', '#dcb68c', '#c89a68'][(i * 3 + j + k) % 4]; const q = W / 4, s = q / 4;
      if ((i + j) % 2) c.fillRect(i * q + 1, j * q + k * s + 1, q - 2, s - 2); else c.fillRect(i * q + k * s + 1, j * q + 1, s - 2, q - 2);
    }
  }, tile: 1.8, wall: blush, panel: cream, rail: gold, ceiling: cream, light: 0xfff0e0 });
  const { g, T, ix, iz } = R;
  BOUTIQUE.room = roomAt(BOUTIQUE.x, BOUTIQUE.z);

  // ---- the mirror, on the back wall facing the door (the glass itself is in multiplayer.js) ----
  const [mx, mz] = T.toWorld(0, -iz + 0.13);
  BOUTIQUE.mirror = { x: mx, z: mz, w: 1.7, h: 2.15, y0: 0.24, frame: 0xc8963c };
  fbox(g, 1.84, 2.3, 0.05, mat.glass, 0, 1.32, -iz + 0.09);
  for (const s of [-1, 1]) { orb(g, 0.07, gold, s * 0.92, 2.47, -iz + 0.15); for (const y of [0.8, 1.3, 1.8, 2.25]) orb(g, 0.045, glowing(0xfff0c8), s * 1.02, y, -iz + 0.12); }
  cyl(g, 1.35, 1.35, 0.012, rose, 0, 0.062, -1.75, 36); cyl(g, 1.15, 1.15, 0.014, cream, 0, 0.066, -1.75, 36);

  // ---- clothes on hangers ----
  const cloth = [0xd9605c, 0x5a8ac8, 0xf0c050, 0x6ab08a, 0xb07ac0, 0xf4efe4, 0x3f5a80, 0xe89858].map(c => tone(c));
  const garment = (x, y, z, m, kind) => {
    const c = new THREE.Group();
    ring(c, 0.028, 0.006, mat.steel, 0, 0.05, 0, 0); fbox(c, 0.3, 0.02, 0.02, wood, 0, 0, 0);
    const body = (r0, r1, hh, yy) => { const o = cyl(c, r0, r1, hh, m, 0, yy, 0, 14); o.scale.z = 0.3; };
    if (kind === 1) { body(0.12, 0.13, 0.3, -0.17); body(0.12, 0.25, 0.5, -0.56); }           // a dress
    else if (kind === 2) for (const s of [-1, 1]) fbox(c, 0.13, 0.75, 0.05, m, s * 0.075, -0.4, 0);   // trousers
    else body(0.16, 0.18, 0.5, -0.27);
    if (kind !== 2) for (const s of [-1, 1]) { const a = cyl(c, 0.045, 0.05, kind ? 0.16 : 0.42, m, s * (kind ? 0.16 : 0.21), kind ? -0.09 : -0.21, 0, 8); a.rotation.z = s * 0.28; }
    c.position.set(x, y, z); c.rotation.y = Math.PI / 2;
    return c;
  };
  const rail = (x, z, len, turned, first) => {
    const r = new THREE.Group();
    for (const s of [-1, 1]) { fbox(r, 0.04, 1.55, 0.04, gold, s * len / 2, 0.82, 0); fbox(r, 0.05, 0.05, 0.5, gold, s * len / 2, 0.09, 0); }
    fbox(r, len, 0.04, 0.04, gold, 0, 1.6, 0);
    const n = Math.floor(len / 0.17);
    for (let i = 0; i < n; i++) r.add(garment(-len / 2 + 0.14 + i * (len - 0.28) / (n - 1), 1.53, 0, cloth[(i * 3 + first) % 8], (i + first) % 3));
    r.position.set(x, 0, z); r.rotation.y = turned ? Math.PI / 2 : 0;
    g.add(r);
    T.addBox(x, z, turned ? 0.27 : len / 2, turned ? len / 2 : 0.27);
  };
  rail(-ix + 0.45, 0.75, 2.2, true, 0);
  rail(-ix + 0.45, 2.35 - 0.05, 0.75, true, 5);
  rail(-2.35, -0.25, 1.7, false, 2);

  // ---- two changing rooms in the back corner ----
  for (const [x, m] of [[-4.1, rose], [-2.65, mint]]) {
    fbox(g, 0.06, 2.2, 1.1, wood, x + 0.72, 1.15, -iz + 0.58);
    T.addBox(x + 0.72, -iz + 0.58, 0.05, 0.55);
    fbox(g, 1.45, 0.05, 0.05, gold, x, 2.2, -iz + 1.12);
    for (let i = 0; i < 9; i++) cyl(g, 0.055, 0.065, 1.95, m, x - 0.62 + i * 0.085, 1.2, -iz + 1.12 + (i % 2) * 0.04, 8);   // the curtain, half drawn
    T.addBox(x - 0.28, -iz + 1.12, 0.38, 0.07);
    fbox(g, 0.6, 0.06, 0.3, wood, x + 0.2, 0.5, -iz + 0.2); fbox(g, 0.3, 0.02, 0.02, gold, x, 1.7, -iz + 0.06);
  }

  // ---- the counter, and the lady behind it ----
  const cx = 2.95, cz = -0.6;
  fbox(g, 0.62, 0.95, 2.6, cream, cx, 0.52, cz); fbox(g, 0.74, 0.07, 2.72, wood, cx, 1.03, cz);
  for (let i = 0; i < 4; i++) fbox(g, 0.03, 0.62, 0.5, rose, cx - 0.32, 0.55, cz - 0.93 + i * 0.62);
  T.addBox(cx, cz, 0.37, 1.36);
  fbox(g, 0.34, 0.2, 0.4, dark, cx + 0.05, 1.16, cz + 0.85); fbox(g, 0.05, 0.22, 0.32, glowing(0x9ad8c0), cx + 0.16, 1.36, cz + 0.85);     // the till
  cyl(g, 0.07, 0.08, 0.02, dark, cx - 0.12, 1.075, cz + 0.4, 14); orb(g, 0.06, gold, cx - 0.12, 1.09, cz + 0.4, 0.8);                      // the bell
  for (let i = 0; i < 4; i++) fbox(g, 0.36, 0.055, 0.3, cloth[i], cx, 1.095 + i * 0.056, cz - 0.95);
  fbox(g, 0.2, 0.28, 0.26, rose, cx + 0.02, 1.2, cz - 0.45); ring(g, 0.06, 0.008, gold, cx + 0.02, 1.36, cz - 0.45, 0, Math.PI / 2);          // a bag, ready to go
  const [lx, lz] = T.toWorld(3.95, cz);
  BOUTIQUE.lady = buildNPC(lx, lz, Math.PI / 2, 'Come in, try something on! (E)', 0x8a5ca8,
    { radius: 0, look: { wear: 'dress', style: 'bun', skin: 0xc68a5c, hair: 0x4a2418, eye: 0x3a5a3a, lashes: true } });

  // ---- shelves behind her, folded jumpers, shoes and hats ----
  for (const y of [0.55, 1.05, 1.55, 2.05]) {
    fbox(g, 0.34, 0.05, 3.0, wood, ix - 0.22, y, cz + 0.1);
    for (let i = 0; i < 6; i++) {
      const z = cz - 1.15 + i * 0.5;
      if (y === 0.55) for (const s of [-1, 1]) { const o = orb(g, 0.055, [dark, cloth[0], cloth[6]][i % 3], ix - 0.24, y + 0.06, z + s * 0.07, 0.7); o.scale.x = 2; }
      else if (y > 2) { cyl(g, 0.17, 0.18, 0.02, cloth[(i + 2) % 8], ix - 0.22, y + 0.04, z, 18); cyl(g, 0.09, 0.11, 0.12, cloth[(i + 2) % 8], ix - 0.22, y + 0.1, z, 16); cyl(g, 0.113, 0.115, 0.03, dark, ix - 0.22, y + 0.065, z, 16); }
      else for (let k = 0; k < 3; k++) fbox(g, 0.26, 0.06, 0.32, cloth[(i * 2 + k + Math.round(y)) % 8], ix - 0.22, y + 0.06 + k * 0.062, z);
    }
  }
  T.addBox(ix - 0.2, cz + 0.1, 0.2, 1.55);

  // ---- a round table of folded things, and somewhere to sit and wait ----
  roundTable(g, T, -1.95, 1.55, 0.55, wood, dark, cream);
  for (let i = 0; i < 5; i++) for (let k = 0; k < 2 + i % 2; k++) fbox(g, 0.24, 0.05, 0.2, cloth[(i + k * 3) % 8], -1.95 + Math.cos(i * 1.257) * 0.32, 0.81 + k * 0.052, 1.55 + Math.sin(i * 1.257) * 0.32, -i * 1.257);
  cyl(g, 0.42, 0.42, 0.32, rose, 2.2, 0.26, 2.0, 24); cyl(g, 0.44, 0.42, 0.1, blush, 2.2, 0.46, 2.0, 24); orb(g, 0.04, gold, 2.2, 0.51, 2.0);
  T.addBox(2.2, 2.0, 0.4, 0.4);
  plantPot(g, T, 4.4, 2.85, mint, tone(0x5a9a58), 1.2);
  for (const [x, z] of [[-2.2, 1.0], [2.0, 1.0], [0, -1.2]]) {                    // little chandeliers
    cyl(g, 0.012, 0.012, 0.5, gold, x, h - 0.25, z, 5); ring(g, 0.26, 0.018, gold, x, 2.72, z);
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; cyl(g, 0.018, 0.018, 0.09, cream, x + Math.cos(a) * 0.26, 2.77, z + Math.sin(a) * 0.26, 6); orb(g, 0.035, glowing(0xffeeb8), x + Math.cos(a) * 0.26, 2.85, z + Math.sin(a) * 0.26, 1.4); }
  }
  picture(g, 1.2, 0.8, ix - 0.06, 1.95, 2.35, -Math.PI / 2, gold, (c, W, H) => {
    c.fillStyle = '#e58aa6'; c.fillRect(0, 0, W, H);
    writeLines(c, ['New look,'], W / 2, H * 0.36, 0, `italic bold ${Math.round(H * 0.24)}px Georgia, serif`, '#fff6ea'); writeLines(c, ['same old you'], W / 2, H * 0.66, 0, `italic ${Math.round(H * 0.18)}px Georgia, serif`, '#fff6ea');
  });

  // ---- shop dummies: one inside, two in the windows ----
  const dummy = (x, z, y, outfit, shirt, pants, turn) => {
    const p = makePerson({ plain: true, style: 'bald', skin: 0xe8dccb, hair: 0xe8dccb, shirt, pants, outfit });
    p.group.position.set(x, y, z); p.group.rotation.y = turn; g.add(p.group);
    cyl(g, 0.3, 0.33, 0.07, gold, x, y - 0.03, z, 20);
  };
  dummy(1.55, -2.65, 0.1, 'suit', 0x3f5a80, 0xd9605c, -0.35);
  T.addBox(1.55, -2.65, 0.32, 0.32);
  const front = d / 2;
  for (const [x, outfit, a, b] of [[-2.75, 'gown', 0x8a5ca8, 0xf0c8dc], [2.75, 'coat', 0x3f8a7a, 0x4a4a5c]]) {
    fbox(g, 1.9, 0.3, 0.85, dark, x, 0.15, front + 0.43); fbox(g, 1.98, 0.1, 0.95, dark, x, 2.42, front + 0.45);
    fbox(g, 1.88, 2.1, 0.02, blush, x, 1.33, front + 0.075);
    for (const s of [-1, 1]) for (const z of [0.04, 0.82]) fbox(g, 0.06, 2.1, 0.06, gold, x + s * 0.92, 1.33, front + z);
    for (const [pw, pd, px, pz] of [[1.8, 0.02, 0, 0.83], [0.02, 0.74, -0.92, 0.43], [0.02, 0.74, 0.92, 0.43]]) fbox(g, pw, 2.08, pd, mat.glassC, x + px, 1.33, front + pz).castShadow = false;
    dummy(x + 0.1, front + 0.45, 0.35, outfit, a, b, x > 0 ? -0.15 : 0.15);
    const bag = x - 0.62; fbox(g, 0.26, 0.2, 0.12, a === 0x8a5ca8 ? gold : rose, bag, 0.4, front + 0.55); ring(g, 0.07, 0.01, dark, bag, 0.51, front + 0.55, 0);
    T.addBox(x, front + 0.43, 0.97, 0.45);
    makeAwning(g, x, 2.62, front + 0.42, 2.2, 0xc85a7c, 0xfbf2e8);
  }
}
