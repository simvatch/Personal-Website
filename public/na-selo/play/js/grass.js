// grass.js — Tufts of grass on the open lawn
// Part of Na Selo. Files share one global scope and load in order (see index.html).
'use strict';

const grassTufts = [];
{
  const CELL = 4, BLOCK = 40, SPACING = 2.3;
  const AREA = { x0: -95, x1: 245, z0: -120, z1: 165 };
  // Footprint of everything standing or painted on the ground
  const taken = new Map(), box = new THREE.Box3();
  scene.updateMatrixWorld(true);
  const mark = b => {
    if (b.max.x - b.min.x > 250) return;
    for (let i = Math.floor(b.min.x / CELL); i <= Math.floor(b.max.x / CELL); i++)
      for (let j = Math.floor(b.min.z / CELL); j <= Math.floor(b.max.z / CELL); j++) {
        const k = i + ',' + j;
        (taken.get(k) || taken.set(k, []).get(k)).push([b.min.x, b.max.x, b.min.z, b.max.z]);
      }
  };
  scene.traverse(o => {
    if (!o.isMesh || o === ground || o.userData.nature) return;   // the hill, the river and the trees answer for themselves
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    if (box.min.y < 0.5 && box.max.y > -1) mark(box);
  });
  for (const r of roadRects) mark({ min: { x: r.minX, z: r.minZ }, max: { x: r.maxX, z: r.maxZ } });
  for (const [x0, x1, z0, z1] of [...STREET.pave, ...PLAZA.pave]) mark({ min: { x: x0, z: z0 }, max: { x: x1, z: z1 } });
  for (const o of obstacles)
    if (o.minY < 0.5) mark({ min: { x: o.minX, z: o.minZ }, max: { x: o.maxX, z: o.maxZ } });
  const clear = (x, z) => natureClear(x, z) && !(taken.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) || [])
    .some(b => x > b[0] - 0.25 && x < b[1] + 0.25 && z > b[2] - 0.25 && z < b[3] + 0.25);

  // One tuft: seven leaning blades
  const P = [], N = [];
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, r = 0.03 + (i % 3) * 0.025, h = 0.17 + (i % 4) * 0.045;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, wx = Math.sin(a) * 0.022, wz = -Math.cos(a) * 0.022;
    P.push(x - wx, 0, z - wz, x + wx, 0, z + wz, x * 2.2, h, z * 2.2);
    for (let k = 0; k < 3; k++) N.push(0, 1, 0);
  }
  const blade = new THREE.BufferGeometry();
  blade.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  blade.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  const bladeMat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  // the same light on both faces of a blade
  bladeMat.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
  };

  // Seeded, so the lawn looks alike for everyone
  let seed = 4242;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const blocks = new Map(), greens = [0x5c9038, 0x82b454, 0x4c7c30, 0x9cc468].map(c => new THREE.Color(c));
  for (let x = AREA.x0; x < AREA.x1; x += SPACING)
    for (let z = AREA.z0; z < AREA.z1; z += SPACING) {
      const px = x + rnd() * SPACING, pz = z + rnd() * SPACING, size = 0.75 + rnd() * 0.8, turn = rnd() * 6.28, tone = Math.floor(rnd() * 4);
      if (!clear(px, pz)) continue;
      const k = Math.floor(px / BLOCK) + ',' + Math.floor(pz / BLOCK);
      (blocks.get(k) || blocks.set(k, []).get(k)).push([px, pz, size, turn, tone]);
    }
  const at = new THREE.Object3D();
  for (const list of blocks.values()) {
    const mesh = new THREE.InstancedMesh(blade, bladeMat, list.length);
    list.forEach(([x, z, size, turn, tone], i) => {
      at.position.set(x, 0, z);
      at.rotation.y = turn;
      at.scale.setScalar(size);
      at.updateMatrix();
      mesh.setMatrixAt(i, at.matrix);
      mesh.setColorAt(i, greens[tone]);
    });
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    scene.add(mesh);
    grassTufts.push(mesh);
  }
}
