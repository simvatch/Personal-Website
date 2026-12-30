// boutique.js — The Outfit Shop, between Trattoria Roma and Sakura Sushi
// Part of Na Selo. Files share one global scope and load in order (see index.html).
// The shop itself is in shops-town.js, the outfits in outfits.js; the menu and the mirror are in multiplayer.js.
'use strict';

const BOUTIQUE = { x: 48, z: 62.5 };
{
  SHOPS.put('boutique');
  HOMES.finish();
  BOUTIQUE.room = roomAt(BOUTIQUE.x, BOUTIQUE.z);
  const T = houseTransform(BOUTIQUE.x, BOUTIQUE.z, Math.PI), iz = 3.35;
  // the mirror, on the back wall facing the door (the glass itself is in multiplayer.js)
  const [mx, mz] = T.toWorld(0, -iz + 0.13);
  BOUTIQUE.mirror = { x: mx, z: mz, w: 1.7, h: 2.15, y0: 0.24, frame: 0xc8963c };
  // the lady behind the counter
  const [lx, lz] = T.toWorld(3.95, -0.6);
  BOUTIQUE.lady = buildNPC(lx, lz, Math.PI / 2, 'Come in, try something on! (E)', 0x8a5ca8,
    { radius: 0, look: { wear: 'dress', style: 'bun', skin: 0xc68a5c, hair: 0x4a2418, eye: 0x3a5a3a, lashes: true } });
}
