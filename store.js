// store.js: the big store next to the Half-Life Mart, and what it sells. Critical Mass has three departments:
// outfitters (kits that change how your figure looks), motors (cars you can drive away) and realty (one estate,
// behind a wall, locked until you buy it). The last item on the board is the plant itself: the reactor rights.
// Everything static merges through the secrets batching helpers; the cars and the mannequins stay live meshes.
import * as THREE from 'three';
import { buildRig, poseRig } from './walk.js';

const $ = (s) => document.querySelector(s);

// ---------------------------------------------------------------- the catalogue
// outfit specs recolour the rig's own materials: jacket is the vest and the upper arms, pants the legs and the pelvis
export const OUTFITS = {
  hivis: { name: 'Site kit', price: 0, blurb: 'Hi-vis, hard hat, headlamp. Issued.', jacket: { c: 0xff7a1a, m: 0, r: 0.9 }, shirt: { c: 0x4a5560, m: 0, r: 0.9 }, pants: { c: 0x2d3e5c, m: 0, r: 0.95 }, boots: { c: 0x1e1a16, m: 0.05, r: 0.85 }, hat: { c: 0xf2e9c8, m: 0.05, r: 1 }, stripes: true, swatch: '#ff7a1a' },
  keynote: { name: 'Keynote jacket kit', price: 250000, blurb: 'Black leather jacket, black on black. For launching things on stage.', jacket: { c: 0x15151a, m: 0.15, r: 0.32 }, shirt: { c: 0x202226 }, pants: { c: 0x101013 }, boots: { c: 0x0c0c0e, r: 0.4 }, nohat: true, hair: { c: 0x2a2622 }, swatch: '#1a1a20' },
  lab: { name: 'Lab coat', price: 120000, blurb: 'White coat, blue shirt. Clipboard not included.', jacket: { c: 0xf4f4f0, m: 0, r: 0.85 }, shirt: { c: 0x3b6ea8 }, pants: { c: 0x4a4f58 }, boots: { c: 0x2a2a2a }, nohat: true, hair: { c: 0x4a3a2a }, swatch: '#f4f4f0' },
  suit: { name: 'Boardroom suit', price: 600000, blurb: 'Navy, slim, quiet. For the fuel desk and the bank.', jacket: { c: 0x1a2238, m: 0.05, r: 0.7 }, shirt: { c: 0xf2f2ee }, pants: { c: 0x1a2238 }, boots: { c: 0x0e0e10, r: 0.3 }, nohat: true, hair: { c: 0x1e1a18 }, swatch: '#1a2238' },
  gold: { name: 'Gold rush kit', price: 5000000, blurb: 'Gold jacket, gold hat. Subtle it is not.', jacket: { c: 0xd4a017, m: 0.9, r: 0.3 }, shirt: { c: 0x141414 }, pants: { c: 0x141414 }, boots: { c: 0x0c0c0c, r: 0.3 }, hat: { c: 0xd4a017, m: 0.9, r: 0.3 }, stripes: true, stripeColor: 0xfff2c0, swatch: '#d4a017' },
  boss: { name: "Owner's kit", price: 0, hidden: true, blurb: 'Comes with the plant. White shirt, navy jacket, gold hard hat.', jacket: { c: 0x1a2238, m: 0.05, r: 0.7 }, shirt: { c: 0xf2f2ee }, pants: { c: 0x1a2238 }, boots: { c: 0x0e0e10, r: 0.3 }, hat: { c: 0xd4a017, m: 0.9, r: 0.3 }, swatch: '#d4a017' },
};
export const CARS = {
  roadster: { name: 'Sodium Roadster', price: 900000, blurb: 'Red, light, loud. Tops out near 95 km/h.', color: 0xb8302a, kind: 'sport', top: 26, accel: 10 },
  coupe: { name: 'Neutron Coupe', price: 2400000, blurb: 'Black. Long bonnet, longer legs. 110 km/h.', color: 0x0e0f12, kind: 'coupe', top: 30, accel: 11 },
  gt: { name: 'Criticality GT', price: 8000000, blurb: 'Gold. The fastest thing on the map that is not a plane. 135 km/h.', color: 0xc9a227, kind: 'super', top: 38, accel: 14 },
};
export const ESTATE = { x0: 216, x1: 262, z0: -84, z1: -40, name: 'The Ridge', price: 40000000 };
export const RIGHTS_PRICE = 100000000;
export const SUNBED_RY = 2.12; // the sunbeds point their feet at the low sun (SUN_LOW is east-north-east), so lying down you look straight at it

export function createStore(ctx) {
  const { scene, M, G, mat, scenery, addBox, addSurf, addRamp, makeDoor, doorLeaf, terrainY, litMat, TX, withSet, occluders, INDOORS, HARD, rigMats, helpers, quests, rig, makeCar, mapLabels } = ctx;
  const { solid, flush, room, canvasFace, plaque, hitbox, light, lampBox } = helpers;
  const H = {};
  const S = { owned: new Set(), outfit: 'hivis', owner: false, cars: {}, carPos: {}, open: false, focus: null, showroom: [], tick: 0 };
  const money = (n) => '$' + Math.round(n).toLocaleString('en-US');

  // ---------------------------------------------------------------- materials
  const dark = M.steelPaint(0x26292e), galv = M.galv(), lit = litMat(), glass = M.glass(), white = M.steelPaint(0xe9e7e1), warmWhite = litMat(0xfff1dc, 1.6);
  const floorGloss = new THREE.MeshPhysicalMaterial({ color: 0x1f2024, metalness: 0.2, roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.1 });
  const concrete = mat(withSet(TX.concrete, 6, 6, { color: 0xb9b4aa, metalness: 0, normalScale: 0.6 }));
  const concreteDark = mat(withSet(TX.concrete, 6, 6, { color: 0x6e6b66, metalness: 0, normalScale: 0.6 }));
  const asphalt = mat(withSet(TX.concrete, 8, 8, { color: 0x3a3a3c, metalness: 0, normalScale: 0.5 }));
  const wallPanel = M.panel(0xd9dadc, 4, 4), ceilDark = M.steelPaint(0x14151a), wood = mat(withSet(TX.paint, 3, 1, { color: 0x8a6a48, metalness: 0, normalScale: 0.5 }));
  const walnut = mat(withSet(TX.paint, 3, 1, { color: 0x4a3324, metalness: 0, normalScale: 0.5 })), linen = M.ceramic(0xd8d2c4), charcoal = M.ceramic(0x2a2c30), brass = new THREE.MeshStandardMaterial({ color: 0xc9a227, metalness: 0.9, roughness: 0.3 });
  const wn = TX.water.clone(); wn.repeat.set(4, 3); wn.needsUpdate = true;
  const water = new THREE.MeshPhysicalMaterial({ color: 0x2a93b8, metalness: 0.25, roughness: 0.06, transparent: true, opacity: 0.72, normalMap: wn, normalScale: new THREE.Vector2(0.35, 0.35), depthWrite: false }); water.userData.keepDouble = true;
  const poolTile = new THREE.MeshStandardMaterial({ color: 0x8fd3e6, roughness: 0.35, emissive: 0x2a6a80, emissiveIntensity: 0.35 });
  const lawn = mat(withSet(TX.concrete, 10, 10, { color: 0x5f7a3c, metalness: 0, normalScale: 0.3 }));
  const plantMat = M.steelPaint(0x2f6b3a), pot = M.ceramic(0x8a6a4a);

  // ---------------------------------------------------------------- the store: a glass box north of the mart, facing the highway
  const BS = { x0: 166, x1: 192, z0: -139.5, z1: -123.5, h: 6.2 };
  const DZ0 = -132.7, DZ1 = -130.3, KIOSK = [171, 0, -131.5];
  const places = { front: [162, 1.2, -131.5], kiosk: [KIOSK[0] - 1.6, 1.2, KIOSK[2]], estate: [ESTATE.x0 - 4, 1.2, -62], house: [246, 3.6, -70] };
  function buildStore() {
    const y0 = 0;
    // the lot: asphalt from the shoulder to the glass, shared with the mart's lot
    solid(G.box(8.2, 0.06, BS.z1 - BS.z0 + 1), asphalt, { x: BS.x0 - 4.1, y: y0 + 0.02, z: (BS.z0 + BS.z1) / 2 }); addSurf(BS.x0 - 8.3, BS.x0 + 0.5, BS.z0 - 0.5, BS.z1 + 0.5, y0 + 0.05);
    HARD.push([BS.x0 - 8.5, BS.x1 + 0.5, BS.z0 - 0.5, BS.z1 + 0.5]); INDOORS.push([BS.x0, BS.x1, BS.z0, BS.z1]);
    room(BS.x0, BS.x1, BS.z0, BS.z1, y0, BS.h, wallPanel, floorGloss, ceilDark, [{ wall: 'w', a0: BS.z0 + 0.8, a1: DZ0 - 0.1, y1: 4.2 }, { wall: 'w', a0: DZ0, a1: DZ1, y1: 2.8 }, { wall: 'w', a0: DZ1 + 0.1, a1: BS.z1 - 0.8, y1: 4.2 }], 0.3);
    // the glass front with a mullion grid, and the double door
    [[BS.z0 + 0.8, DZ0 - 0.1], [DZ1 + 0.1, BS.z1 - 0.8]].forEach(([a0, a1]) => { solid(G.box(0.06, 4.2, a1 - a0), glass, { x: BS.x0 - 0.15, y: y0 + 2.1, z: (a0 + a1) / 2 }); addBox(BS.x0 - 0.3, BS.x0, y0, y0 + 4.2, a0, a1); for (let z = a0 + 2; z < a1 - 0.5; z += 2) solid(G.box(0.1, 4.2, 0.08), dark, { x: BS.x0 - 0.15, y: y0 + 2.1, z }); solid(G.box(0.1, 0.08, a1 - a0), dark, { x: BS.x0 - 0.15, y: y0 + 2.4, z: (a0 + a1) / 2 }); });
    makeDoor(scene, { kind: 'slide', hinge: [BS.x0 - 0.28, y0, DZ0], axis: 'z', sign: 1, width: DZ1 - DZ0, height: 2.75, thick: 0.05, mesh: doorLeaf(DZ1 - DZ0, 2.75, M.glass(), { window: false, bar: false, thick: 0.05 }), label: 'Critical Mass', auto: true });
    // fascia: a dark band with the lit name, and a canopy over the door
    const fascia = canvasFace(2048, 256, (g) => { g.fillStyle = '#121214'; g.fillRect(0, 0, 2048, 256); g.fillStyle = '#fffcf4'; g.font = '800 132px Inter, Aspekta, system-ui, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText('CRITICAL MASS', 70, 118); g.fillStyle = '#ffd040'; g.fillRect(70, 196, 1180, 8); g.fillStyle = '#9a9ca3'; g.font = '600 48px Inter, Aspekta, system-ui, sans-serif'; g.textAlign = 'right'; g.fillText('OUTFITTERS  ·  MOTORS  ·  REALTY', 1980, 128); }, { emissive: 0.75 });
    solid(G.box(0.4, 1.6, BS.z1 - BS.z0 + 0.8), dark, { x: BS.x0 - 0.35, y: y0 + BS.h - 0.8, z: (BS.z0 + BS.z1) / 2 });
    scenery(new THREE.PlaneGeometry(BS.z1 - BS.z0 + 0.4, 1.3), fascia, { x: BS.x0 - 0.57, y: y0 + BS.h - 0.8, z: (BS.z0 + BS.z1) / 2, ry: -Math.PI / 2, cast: false });
    solid(G.box(3.2, 0.12, 5.0), dark, { x: BS.x0 - 1.7, y: y0 + 3.3, z: (DZ0 + DZ1) / 2 }); lampBox(BS.x0 - 1.7, y0 + 3.22, (DZ0 + DZ1) / 2, 1.6, 0xfff6e6);
    // ceiling: four light troughs and the borrowed lights
    for (const z of [-136.5, -126.5]) for (const x of [171, 180, 189]) { solid(G.box(4.0, 0.06, 0.4), warmWhite, { x, y: y0 + BS.h - 0.04, z }); }
    light(174, y0 + 5.6, -135, 0xfff1dc, 9, 14); light(186, y0 + 5.6, -127, 0xfff1dc, 9, 14); light(176, y0 + 5.6, -129, 0xfff1dc, 7, 12);
    // the sales desk: a long counter, a till, the clerk behind it facing the door
    const [kx, , kz] = KIOSK;
    solid(G.box(0.8, 1.05, 3.6), walnut, { x: kx, y: y0 + 0.525, z: kz }); solid(G.box(1.0, 0.06, 3.8), white, { x: kx, y: y0 + 1.08, z: kz }); addBox(kx - 0.5, kx + 0.5, y0, y0 + 1.1, kz - 1.9, kz + 1.9);
    solid(G.box(0.36, 0.3, 0.42), dark, { x: kx, y: y0 + 1.26, z: kz + 1.0 }); solid(G.box(0.3, 0.2, 0.02), litMat(0x9fe6ff, 0.8), { x: kx - 0.19, y: y0 + 1.31, z: kz + 1.0 });
    const clerk = buildRig({ ...rigMats(), hivis: M.steelPaint(0x1a2238), hat: new THREE.MeshStandardMaterial({ color: 0x1a2238, roughness: 0.9 }) }, G, { hat: false });
    clerk.root.visible = true; clerk.root.position.set(kx + 0.75, y0, kz); clerk.root.rotation.y = -Math.PI / 2; poseRig(clerk, 0, 0); clerk.armL.rotation.x = -0.5; clerk.armR.rotation.x = -0.5; clerk.stripes.forEach((s) => { s.visible = false; });
    bake(clerk.root); // a still figure merges into the static batches: one draw call per material instead of one per limb
    addBox(kx + 0.45, kx + 1.05, y0, y0 + 1.8, kz - 0.4, kz + 0.4);
    hitbox(kx + 0.75, y0 + 0.9, kz, 0.8, 1.8, 0.8, { use: 'shop', name: 'Sales desk' });
    hitbox(kx - 0.1, y0 + 0.8, kz, 1.2, 1.6, 3.8, { use: 'shop', name: 'Sales desk' });
    // a board behind the desk with the departments
    const board = canvasFace(1024, 640, (g) => { g.fillStyle = '#14161a'; g.fillRect(0, 0, 1024, 640); g.fillStyle = '#ffd040'; g.fillRect(60, 70, 12, 500); g.fillStyle = '#fffcf4'; g.font = '800 84px Inter, Aspekta, system-ui, sans-serif'; g.textBaseline = 'middle'; g.fillText('CRITICAL MASS', 110, 120); g.font = '500 44px Inter, Aspekta, system-ui, sans-serif'; g.fillStyle = '#c9cbd1'; ['OUTFITTERS  ·  kits from $120,000', 'MOTORS  ·  cars from $900,000', 'REALTY  ·  The Ridge, one estate', 'THE PLANT  ·  reactor rights, $100,000,000, revenue included'].forEach((t, i) => g.fillText(t, 110, 230 + i * 92)); g.fillStyle = '#ffd040'; g.font = '600 34px Inter, Aspekta, system-ui, sans-serif'; g.fillText('Press E at the desk, a mannequin or a car to buy.', 110, 590); });
    scenery(new THREE.PlaneGeometry(4.8, 3.0), board, { x: kx + 1.6, y: y0 + 2.4, z: kz, ry: -Math.PI / 2, cast: false });
    solid(G.box(0.2, 3.4, 5.2), dark, { x: kx + 1.75, y: y0 + 2.4, z: kz }); addBox(kx + 1.6, kx + 1.9, y0, y0 + 3.4, kz - 2.6, kz + 2.6);
    // outfitters along the north wall: a plinth and a mannequin for each kit, a price plaque above
    const kits = Object.entries(OUTFITS).filter(([, o]) => !o.hidden);
    kits.forEach(([id, o], i) => {
      const x = 176 + i * 3.4, z = BS.z0 + 1.9;
      solid(G.cyl(0.75, 0.3, 24), white, { x, y: y0 + 0.15, z }); solid(G.cyl(0.8, 0.04, 24), brass, { x, y: y0 + 0.32, z });
      const m = buildRig(rigMats(), G); applyOutfitTo(m, o); m.root.visible = true; m.root.position.set(x, y0 + 0.34, z); m.root.rotation.y = Math.PI - 0.2 + i * 0.1; poseRig(m, 0, 0); m.armL.rotation.x = -0.25; m.armR.rotation.x = 0.3;
      bake(m.root);
      hitbox(x, y0 + 1.3, z, 1.1, 2.0, 1.1, { use: 'shopitem', shopId: id, name: o.name });
      addBox(x - 0.8, x + 0.8, y0, y0 + 0.34, z - 0.8, z + 0.8);
      plaque(x, y0 + 2.6, BS.z0 + 0.17, 0, o.name, [o.price ? money(o.price) : 'Issued, free', o.blurb], 2.6);
      lampBox(x, y0 + BS.h - 0.04, z + 1.2, 1.2, 0xfff6e6);
    });
    // motors along the south wall: three cars on turntables, nose to the glass
    Object.entries(CARS).forEach(([id, c], i) => {
      const x = 174.5 + i * 6.4, z = BS.z1 - 3.4;
      solid(G.cyl(3.2, 0.12, 40), charcoal, { x, y: y0 + 0.06, z }); solid(G.cyl(3.25, 0.03, 40), brass, { x, y: y0 + 0.13, z });
      const v = makeCar({ x, z, yaw: Math.PI / 2, color: c.color, kind: c.kind, name: c.name, drivable: false, lift: 0.14 });
      v.group.traverse((q) => { if (q.isMesh) { q.userData.use = 'shopitem'; q.userData.shopId = id; q.userData.name = c.name; q.userData.useDist = 4.2; } });
      S.showroom.push({ v, id });
      plaque(x, y0 + 2.6, BS.z1 - 0.17, Math.PI, c.name, [money(c.price), c.blurb], 3.0);
    });
    // realty on the east wall: the estate model under glass, the deed in a case, and the two boards
    const mx = BS.x1 - 2.2, mz = -136;
    solid(G.box(3.4, 0.9, 2.2), walnut, { x: mx, y: y0 + 0.45, z: mz }); addBox(mx - 1.7, mx + 1.7, y0, y0 + 1.6, mz - 1.1, mz + 1.1);
    solid(G.box(3.2, 0.03, 2.0), lawn, { x: mx, y: y0 + 0.92, z: mz });
    solid(G.box(1.3, 0.12, 1.0), concrete, { x: mx + 0.2, y: y0 + 0.99, z: mz }); solid(G.box(1.0, 0.22, 0.5), white, { x: mx + 0.25, y: y0 + 1.16, z: mz - 0.2 }); solid(G.box(0.7, 0.18, 0.35), white, { x: mx + 0.3, y: y0 + 1.14, z: mz + 0.25 }); solid(G.box(0.4, 0.02, 0.2), water, { x: mx - 0.3, y: y0 + 1.06, z: mz + 0.1 });
    solid(G.box(3.4, 1.0, 2.2), glass, { x: mx, y: y0 + 1.45, z: mz });
    hitbox(mx, y0 + 1.2, mz, 3.6, 1.6, 2.4, { use: 'shopitem', shopId: 'house', name: ESTATE.name });
    plaque(BS.x1 - 0.17, y0 + 2.8, mz, -Math.PI / 2, ESTATE.name, [money(ESTATE.price), 'One estate on the rise above town. Walled, gated, and locked until it is yours.'], 3.2);
    const cx = BS.x1 - 1.6, cz = -127;
    solid(G.cyl(0.5, 1.1, 20), dark, { x: cx, y: y0 + 0.55, z: cz }); solid(G.box(0.7, 0.6, 0.7), glass, { x: cx, y: y0 + 1.42, z: cz }); solid(G.box(0.42, 0.3, 0.02), brass, { x: cx, y: y0 + 1.4, z: cz, ry: -Math.PI / 2 });
    addBox(cx - 0.5, cx + 0.5, y0, y0 + 1.8, cz - 0.5, cz + 0.5);
    hitbox(cx, y0 + 1.2, cz, 1.2, 1.8, 1.2, { use: 'shopitem', shopId: 'rights', name: 'Reactor rights' });
    plaque(BS.x1 - 0.17, y0 + 2.8, cz, -Math.PI / 2, 'Reactor rights', [money(RIGHTS_PRICE), 'The deed to the plant and its revenue: $25,000 a second at full power. You get the hat.'], 3.2);
    // a few plants
    [[168.5, -138.5], [168.5, -124.5], [190.5, -131.5]].forEach(([x, z]) => { solid(G.cyl(0.3, 0.6, 10), pot, { x, y: y0 + 0.3, z }); solid(G.sphere(0.6, 10), plantMat, { x, y: y0 + 1.15, z }); addBox(x - 0.35, x + 0.35, y0, y0 + 1.2, z - 0.35, z + 0.35); });
    mapLabels?.push({ name: 'Critical Mass', x: 179, z: -131.5 });
  }

  // ---------------------------------------------------------------- the estate: a walled rise above the town, the house on a podium
  const PD = { x0: 230, x1: 260, z0: -82, z1: -44, h: 2.4 }; // the podium
  const W1 = { x0: 236, x1: 258, z0: -78, z1: -62, h: 5.0 }; // the great pavilion
  const W2 = { x0: 236, x1: 258, z0: -54, z1: -46, h: 4.0 }; // the bedroom wing
  const GL = { x0: 246, x1: 250 }; // the glass gallery between them
  const GATE = { z0: -65, z1: -59 };
  function buildEstate() {
    const y0 = 0, E = ESTATE, P = PD, Y = y0 + P.h;
    HARD.push([E.x0, E.x1, E.z0, E.z1]); INDOORS.push([W1.x0, W1.x1, W1.z0, W1.z1, Y + W1.h], [W2.x0, W2.x1, W2.z0, W2.z1, Y + W2.h], [GL.x0, GL.x1, W1.z1, W2.z0, Y + 3.4]);
    // the perimeter wall, capped, with a gate on the west side. Each face is one merged box plus a collider.
    const wall = (x0, x1, z0, z1) => { solid(G.box(x1 - x0, 2.6, z1 - z0), concreteDark, { x: (x0 + x1) / 2, y: y0 + 1.3, z: (z0 + z1) / 2 }); solid(G.box(x1 - x0 + 0.16, 0.14, z1 - z0 + 0.16), concrete, { x: (x0 + x1) / 2, y: y0 + 2.67, z: (z0 + z1) / 2 }); addBox(x0, x1, y0, y0 + 2.75, z0, z1); };
    wall(E.x0, E.x1, E.z0 - 0.4, E.z0); wall(E.x0, E.x1, E.z1, E.z1 + 0.4); wall(E.x1, E.x1 + 0.4, E.z0, E.z1);
    wall(E.x0 - 0.4, E.x0, E.z0, GATE.z0 - 0.5); wall(E.x0 - 0.4, E.x0, GATE.z1 + 0.5, E.z1);
    [GATE.z0 - 0.5, GATE.z1 + 0.5].forEach((z) => { solid(G.box(0.7, 3.2, 0.7), concrete, { x: E.x0 - 0.2, y: y0 + 1.6, z }); addBox(E.x0 - 0.55, E.x0 + 0.15, y0, y0 + 3.2, z - 0.35, z + 0.35); lampBox(E.x0 - 0.75, y0 + 3.0, z, 1.4, 0xfff1dc); });
    // the gate: two sliding leaves of dark steel slats, locked to the deed
    const leaf = (hinge, sign) => makeDoor(scene, { kind: 'slide', hinge: [E.x0 - 0.2, y0, hinge], axis: 'z', sign, width: (GATE.z1 - GATE.z0) / 2, height: 2.5, thick: 0.08, mesh: doorLeaf((GATE.z1 - GATE.z0) / 2, 2.5, M.steelPaint(0x1c1e22), { window: false, bar: false, slats: 9 }), label: 'The Ridge · gate' });
    const g1 = leaf((GATE.z0 + GATE.z1) / 2, -1), g2 = leaf((GATE.z0 + GATE.z1) / 2, 1); g1.lock = g2.lock = 'deed'; g1.autoFor = g2.autoFor = 'deed'; S.gates = [g1, g2];
    // the name on the wall, lit
    const nameFace = canvasFace(1024, 256, (g) => { g.fillStyle = '#2b2a28'; g.fillRect(0, 0, 1024, 256); g.fillStyle = '#fffcf4'; g.font = '600 110px Inter, Aspekta, system-ui, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText('THE RIDGE', 512, 128); }, { emissive: 0.5 });
    scenery(new THREE.PlaneGeometry(4.0, 1.0), nameFace, { x: E.x0 - 0.42, y: y0 + 1.6, z: GATE.z1 + 4.2, ry: -Math.PI / 2, cast: false });
    // the drive: asphalt from the town block to the gate, then across the lawn to the parking court
    { const ax = 190, az = -94, bx = E.x0 - 0.5, bz = -62, L = Math.hypot(bx - ax, bz - az); solid(G.box(L + 2, 0.05, 6), asphalt, { x: (ax + bx) / 2, y: y0 + 0.02, z: (az + bz) / 2, ry: -Math.atan2(bz - az, bx - ax) }); }
    solid(G.box(P.x0 - E.x0 - 2, 0.05, 8), asphalt, { x: (E.x0 + P.x0) / 2 - 1, y: y0 + 0.02, z: -62 });
    solid(G.box(10, 0.05, 20), asphalt, { x: 224, y: y0 + 0.02, z: -52 }); // the parking court
    // lawn inside the wall, and a hedge line along the inside of the wall
    solid(G.box(E.x1 - E.x0, 0.03, E.z1 - E.z0), lawn, { x: (E.x0 + E.x1) / 2, y: y0 + 0.012, z: (E.z0 + E.z1) / 2 });
    for (let x = E.x0 + 2; x < E.x1 - 1; x += 2.2) { solid(G.box(1.6, 1.4, 1.2), plantMat, { x, y: y0 + 0.7, z: E.z0 + 1.2 }); solid(G.box(1.6, 1.4, 1.2), plantMat, { x, y: y0 + 0.7, z: E.z1 - 1.2 }); }
    addBox(E.x0, E.x1, y0, y0 + 1.4, E.z0, E.z0 + 1.8); addBox(E.x0, E.x1, y0, y0 + 1.4, E.z1 - 1.8, E.z1);
    // carport by the court: a thin roof on six columns
    // (the first columns stand north of the drive's edge at z -58, so a car coming through the gate cannot clip one)
    [[219, -57.5], [219, -50.5], [219, -43.5], [229, -57.5], [229, -50.5], [229, -43.5]].forEach(([x, z]) => { solid(G.box(0.3, 3.0, 0.3), dark, { x, y: y0 + 1.5, z }); addBox(x - 0.15, x + 0.15, y0, y0 + 3, z - 0.15, z + 0.15); });
    solid(G.box(11, 0.25, 17), white, { x: 224, y: y0 + 3.1, z: -50.5 }); solid(G.box(10.6, 0.06, 16.6), concreteDark, { x: 224, y: y0 + 3.25, z: -50.5 });
    // the podium: a concrete plinth with a grand stair on the west face, planted edges
    solid(G.box(P.x1 - P.x0, P.h, P.z1 - P.z0), concrete, { x: (P.x0 + P.x1) / 2, y: y0 + P.h / 2, z: (P.z0 + P.z1) / 2 });
    addBox(P.x0, P.x1, y0, Y, P.z0, P.z1);
    addSurf(P.x0, P.x1, P.z0, P.z1, Y);
    { const sx0 = P.x0 - 12, sx1 = P.x0, n = 14; for (let i = 0; i < n; i++) { const x = sx0 + (i + 0.5) * (sx1 - sx0) / n, h = (i + 1) * P.h / n; solid(G.box((sx1 - sx0) / n + 0.02, h, GATE.z1 - GATE.z0 + 2), concrete, { x, y: y0 + h / 2, z: -62 }); } addRamp(sx0, sx1, GATE.z0 - 1, GATE.z1 + 1, y0, Y, 'x'); }
    [GATE.z0 - 1.4, GATE.z1 + 1.4].forEach((z) => { solid(G.box(12, 0.5, 0.6), concrete, { x: P.x0 - 6, y: Y - 0.25, z }); solid(G.box(11.6, 0.3, 0.4), plantMat, { x: P.x0 - 6, y: Y + 0.15, z }); addBox(P.x0 - 12, P.x0, y0, Y + 0.3, z - 0.3, z + 0.3); });
    // the great pavilion: glass on three sides, a solid art wall on the east, a white fascia that overhangs
    const wopen = (w, a0, a1) => ({ wall: w, a0, a1, y1: W1.h - 0.6 });
    const DA0 = -71.3, DA1 = -68.7; // the front door in the west wall
    room(W1.x0, W1.x1, W1.z0, W1.z1, Y, W1.h, white, floorGloss, null, [wopen('w', W1.z0 + 1, DA0 - 0.1), { wall: 'w', a0: DA0, a1: DA1, y1: 3.0 }, wopen('w', DA1 + 0.1, W1.z1 - 1), wopen('n', W1.x0 + 1, W1.x1 - 1), wopen('s', W1.x0 + 1, GL.x0 - 0.2), { wall: 's', a0: GL.x0 - 0.1, a1: GL.x1 + 0.1, y1: 3.4 }, wopen('s', GL.x1 + 0.2, W1.x1 - 1)], 0.35);
    const pane = (x, z, w, d, h) => { solid(G.box(w, h, d), glass, { x, y: Y + h / 2, z }); addBox(x - w / 2, x + w / 2, Y, Y + h, z - d / 2, z + d / 2); };
    const GH = W1.h - 0.6;
    pane(W1.x0 - 0.17, (W1.z0 + 1 + DA0 - 0.1) / 2, 0.06, DA0 - 0.1 - (W1.z0 + 1), GH); // west glass, north of the door
    pane(W1.x0 - 0.17, (DA1 + 0.1 + W1.z1 - 1) / 2, 0.06, W1.z1 - 1 - (DA1 + 0.1), GH); // west glass, south of the door
    pane((W1.x0 + W1.x1) / 2, W1.z0 - 0.17, W1.x1 - W1.x0 - 2, 0.06, GH); // north glass, the long view
    pane((W1.x0 + 1 + GL.x0 - 0.2) / 2, W1.z1 + 0.17, GL.x0 - 0.2 - (W1.x0 + 1), 0.06, GH); pane((GL.x1 + 0.2 + W1.x1 - 1) / 2, W1.z1 + 0.17, W1.x1 - 1 - (GL.x1 + 0.2), 0.06, GH); // south glass either side of the gallery
    for (let z = W1.z0 + 3; z < W1.z1 - 0.5; z += 3) if (z < DA0 - 0.3 || z > DA1 + 0.3) solid(G.box(0.12, GH, 0.1), dark, { x: W1.x0 - 0.17, y: Y + GH / 2, z });
    for (let x = W1.x0 + 3; x < W1.x1 - 0.5; x += 3) { solid(G.box(0.1, GH, 0.12), dark, { x, y: Y + GH / 2, z: W1.z0 - 0.17 }); if (x < GL.x0 - 0.3 || x > GL.x1 + 0.3) solid(G.box(0.1, GH, 0.12), dark, { x, y: Y + GH / 2, z: W1.z1 + 0.17 }); }
    const front = makeDoor(scene, { kind: 'slide', hinge: [W1.x0 - 0.3, Y, DA0], axis: 'z', sign: 1, width: DA1 - DA0, height: 3.0, thick: 0.05, mesh: doorLeaf(2.6, 3.0, M.glass(), { window: false, bar: false, thick: 0.05 }), label: 'The Ridge · front door' }); front.lock = 'deed'; S.front = front;
    // roof slab and a white fascia that reaches past the glass; the roof is a terrace
    solid(G.box(W1.x1 - W1.x0 + 3.6, 0.5, W1.z1 - W1.z0 + 3.6), white, { x: (W1.x0 + W1.x1) / 2, y: Y + W1.h + 0.25, z: (W1.z0 + W1.z1) / 2 });
    solid(G.box(W1.x1 - W1.x0 + 0.7, 0.12, W1.z1 - W1.z0 + 0.7), concreteDark, { x: (W1.x0 + W1.x1) / 2, y: Y + W1.h + 0.56, z: (W1.z0 + W1.z1) / 2 });
    addSurf(W1.x0 - 1.8, W1.x1 + 1.8, W1.z0 - 1.8, W1.z1 + 1.8, Y + W1.h + 0.62);
    { const ty = Y + W1.h + 0.5, gx0 = W1.x0 - 1.8, gx1 = W1.x1 + 1.8, gz0 = W1.z0 - 1.8, gz1 = W1.z1 + 1.8, lx0 = W1.x0 + 8.2, lx1 = W1.x0 + 10.2; // glass parapet, open at the stair landing
      [[gx0, lx0, gz0, gz0], [lx1, gx1, gz0, gz0], [gx0, gx1, gz1, gz1], [gx0, gx0, gz0, gz1], [gx1, gx1, gz0, gz1]].forEach(([ax, bx, az, bz]) => { const w = Math.max(0.06, bx - ax), d = Math.max(0.06, bz - az); solid(G.box(w, 1.15, d), glass, { x: (ax + bx) / 2, y: ty + 0.6, z: (az + bz) / 2 }); addBox(Math.min(ax, bx) - 0.08, Math.max(ax, bx) + 0.08, ty, ty + 1.2, Math.min(az, bz) - 0.08, Math.max(az, bz) + 0.08); }); }
    // terrace furniture: four sunbeds turned to face the low sun, a hot tub, a fire bowl. E on a sunbed lies you down to watch the sunset.
    { const T = Y + W1.h + 0.62, ry = SUNBED_RY;
      [-1.5, -0.5, 0.5, 1.5].map((k) => [243 + Math.cos(ry) * 2.4 * k, -73 - Math.sin(ry) * 2.4 * k]).forEach(([x, z]) => { // a row side by side across the view, so no bed blocks another's sunset
        const g = new THREE.Group(); g.position.set(x, T, z); g.rotation.y = ry; g.updateMatrixWorld(true);
        solid(G.box(0.8, 0.22, 2.0), linen, { parent: g, y: 0.14 }); solid(G.box(0.8, 0.75, 0.3), linen, { parent: g, y: 0.42, z: -0.9, rx: -0.55 }); solid(G.box(0.7, 0.08, 1.6), walnut, { parent: g, y: 0.02 });
        [[-0.3, -0.7], [0.3, -0.7], [-0.3, 0.8], [0.3, 0.8]].forEach(([dx, dz]) => solid(G.cyl(0.03, 0.26, 8), dark, { parent: g, x: dx, y: 0.0, z: dz }));
        addBox(x - 1.15, x + 1.15, T, T + 0.5, z - 1.15, z + 1.15);
        hitbox(x, T + 0.45, z, 2.3, 0.9, 2.3, { use: 'lounge', name: 'Sunbed', lx: x, ly: T, lz: z, ry });
      }); }
    solid(G.cyl(1.6, 0.9, 28), charcoal, { x: 255, y: Y + W1.h + 1.07, z: -66 }); solid(G.cyl(1.4, 0.04, 28), water, { x: 255, y: Y + W1.h + 1.5, z: -66 }); addBox(253.3, 256.7, Y + W1.h + 0.62, Y + W1.h + 1.6, -67.7, -64.3);
    solid(G.cyl(0.7, 0.4, 20), charcoal, { x: 240, y: Y + W1.h + 0.82, z: -66 }); solid(G.sphere(0.3, 10), litMat(0xff7a1a, 1.8), { x: 240, y: Y + W1.h + 1.05, z: -66 }); addBox(239.2, 240.8, Y + W1.h + 0.62, Y + W1.h + 1.1, -66.8, -65.2);
    // the terrace stair: steel, along the north face of the pavilion, east end up, a landing that bridges to the terrace
    { const sz = W1.z0 - 2.9, sx0 = W1.x0 - 1.8, sx1 = W1.x0 + 8.2, top = Y + W1.h + 0.62, n = 20; for (let i = 0; i < n; i++) { const x = sx0 + (i + 0.5) * (sx1 - sx0) / n, h = (i + 1) * (top - Y) / n; solid(G.box((sx1 - sx0) / n + 0.02, 0.08, 1.6), dark, { x, y: Y + h - 0.04, z: sz }); } addRamp(sx0, sx1, sz - 0.8, sz + 0.8, Y, top, 'x');
      const ang = Math.atan2(top - Y, sx1 - sx0), rl = Math.hypot(top - Y, sx1 - sx0); [sz + 0.85, sz - 0.85].forEach((rz) => { solid(G.box(rl, 0.06, 0.06), galv, { x: (sx0 + sx1) / 2, y: (Y + top) / 2 + 1.0, z: rz, rz: ang }); for (let x = sx0 + 1; x < sx1; x += 2) solid(G.box(0.04, 1.0, 0.04), galv, { x, y: Y + (x - sx0) / (sx1 - sx0) * (top - Y) + 0.5, z: rz }); });
      solid(G.box(2.0, 0.1, (W1.z0 - 1.8) - (sz - 0.8)), dark, { x: sx1 + 1.0, y: top - 0.05, z: ((sz - 0.8) + (W1.z0 - 1.8)) / 2 }); addSurf(sx1, sx1 + 2.0, sz - 0.8, W1.z0 - 1.8, top);
      solid(G.box(0.06, 1.1, (W1.z0 - 1.8) - (sz - 0.8)), glass, { x: sx1 + 2.0, y: top + 0.55, z: ((sz - 0.8) + (W1.z0 - 1.8)) / 2 }); addBox(sx1 + 1.95, sx1 + 2.1, top, top + 1.2, sz - 0.8, W1.z0 - 1.8); solid(G.box(2.0, 1.1, 0.06), glass, { x: sx1 + 1.0, y: top + 0.55, z: sz - 0.8 }); addBox(sx1, sx1 + 2.0, top, top + 1.2, sz - 0.9, sz - 0.75); }
    // the gallery: a glass link to the bedroom wing
    room(GL.x0, GL.x1, W1.z1, W2.z0, Y, 3.4, white, floorGloss, concreteDark, [{ wall: 'n', a0: GL.x0 - 0.4, a1: GL.x1 + 0.4, y1: 3.4 }, { wall: 's', a0: GL.x0 - 0.4, a1: GL.x1 + 0.4, y1: 3.4 }, { wall: 'w', a0: W1.z1 + 0.3, a1: W2.z0 - 0.3, y1: 3.2 }, { wall: 'e', a0: W1.z1 + 0.3, a1: W2.z0 - 0.3, y1: 3.2 }], 0.3);
    pane(GL.x0 - 0.15, (W1.z1 + W2.z0) / 2, 0.06, W2.z0 - W1.z1 - 0.6, 3.2); pane(GL.x1 + 0.15, (W1.z1 + W2.z0) / 2, 0.06, W2.z0 - W1.z1 - 0.6, 3.2);
    // the bedroom wing: solid walls, a glass south face onto the pool court
    room(W2.x0, W2.x1, W2.z0, W2.z1, Y, W2.h, white, floorGloss, white, [{ wall: 'n', a0: GL.x0 - 0.1, a1: GL.x1 + 0.1, y1: 3.4 }, { wall: 'n', a0: W2.x0 + 1, a1: GL.x0 - 0.3, y1: W2.h - 0.5 }, { wall: 'n', a0: GL.x1 + 0.3, a1: W2.x1 - 1, y1: W2.h - 0.5 }], 0.35);
    pane((W2.x0 + 1 + GL.x0 - 0.3) / 2, W2.z0 - 0.17, GL.x0 - 0.3 - W2.x0 - 1, 0.06, W2.h - 0.5); pane((GL.x1 + 0.3 + W2.x1 - 1) / 2, W2.z0 - 0.17, W2.x1 - 1 - GL.x1 - 0.3, 0.06, W2.h - 0.5);
    solid(G.box(W2.x1 - W2.x0 + 3.0, 0.5, W2.z1 - W2.z0 + 3.0), white, { x: (W2.x0 + W2.x1) / 2, y: Y + W2.h + 0.25, z: (W2.z0 + W2.z1) / 2 });
    solid(G.box(W2.x1 - W2.x0 + 2.6, 0.06, W2.z1 - W2.z0 + 2.6), concreteDark, { x: (W2.x0 + W2.x1) / 2, y: Y + W2.h + 0.53, z: (W2.z0 + W2.z1) / 2 });
    // the pool court west of the gallery: an infinity pool with a glass edge, a deck, two palms in pots
    { const px0 = 237, px1 = 245, pz0 = -61, pz1 = -55; solid(G.box(px1 - px0 + 0.6, 0.5, pz1 - pz0 + 0.6), charcoal, { x: (px0 + px1) / 2, y: Y + 0.25, z: (pz0 + pz1) / 2 }); solid(G.box(px1 - px0, 0.04, pz1 - pz0), poolTile, { x: (px0 + px1) / 2, y: Y + 0.5, z: (pz0 + pz1) / 2 }); [[px0 + 0.1, 0.1, pz1 - pz0], [px1 - 0.1, 0.1, pz1 - pz0]].forEach(([x, w, d]) => solid(G.box(w, 0.9, d), poolTile, { x, y: Y + 0.95, z: (pz0 + pz1) / 2 })); solid(G.box(px1 - px0, 0.9, 0.1), poolTile, { x: (px0 + px1) / 2, y: Y + 0.95, z: pz1 - 0.05 }); solid(G.box(px1 - px0, 0.02, pz1 - pz0), water, { x: (px0 + px1) / 2, y: Y + 1.3, z: (pz0 + pz1) / 2 }); solid(G.box(px1 - px0 + 0.6, 0.9, 0.05), glass, { x: (px0 + px1) / 2, y: Y + 0.95, z: pz0 - 0.3 }); addBox(px0 - 0.3, px1 + 0.3, Y, Y + 1.4, pz0 - 0.35, pz1 + 0.3); }
    [[252, -56], [256, -56]].forEach(([x, z]) => { solid(G.cyl(0.5, 0.8, 12), pot, { x, y: Y + 0.4, z }); solid(G.cyl(0.08, 3.2, 8), wood, { x, y: Y + 2.3, z }); solid(G.sphere(1.1, 10), plantMat, { x, y: Y + 4.0, z }); addBox(x - 0.5, x + 0.5, Y, Y + 1.0, z - 0.5, z + 0.5); });
    // inside the pavilion: a kitchen island, a long sofa, a dining table, a fireplace wall with a lit slot, art, a lamp
    const F = Y + 0.1;
    solid(G.box(4.0, 0.95, 1.2), charcoal, { x: 252, y: F + 0.475, z: -75 }); solid(G.box(4.2, 0.06, 1.4), white, { x: 252, y: F + 0.98, z: -75 }); addBox(249.9, 254.1, F, F + 1.0, -75.7, -74.3);
    solid(G.box(5.6, 2.3, 0.65), walnut, { x: 254.5, y: F + 1.15, z: W1.z0 + 0.65 }); addBox(251.7, 257.3, F, F + 2.3, W1.z0, W1.z0 + 1.0); // tall cabinets
    solid(G.box(0.6, 0.45, 5.0), linen, { x: 239.5, y: F + 0.225, z: -67.5 }); solid(G.box(0.3, 0.5, 5.0), linen, { x: 239.2, y: F + 0.65, z: -67.5 }); addBox(239.1, 239.9, F, F + 0.9, -70, -65); // sofa facing the fireplace
    solid(G.box(2.6, 0.02, 5.0), M.ceramic(0xb9a88c), { x: 241.5, y: F + 0.02, z: -67.5 }); // rug
    solid(G.box(0.9, 0.35, 0.9), walnut, { x: 241.6, y: F + 0.175, z: -67.5 }); addBox(241.15, 242.05, F, F + 0.4, -67.95, -67.05);
    solid(G.box(0.5, 3.6, 6.0), concreteDark, { x: W1.x1 - 0.6, y: F + 1.8, z: -67.5 }); solid(G.box(0.1, 0.5, 2.2), litMat(0xff8a2a, 1.5), { x: W1.x1 - 0.86, y: F + 0.6, z: -67.5 }); addBox(W1.x1 - 0.9, W1.x1, F, F + 3.6, -70.5, -64.5); // fireplace wall
    solid(G.box(3.2, 0.08, 1.2), walnut, { x: 247, y: F + 0.76, z: -74.5 }); [[-1.2, 0], [0, 0], [1.2, 0]].forEach(([dx]) => { solid(G.box(0.12, 0.76, 0.12), dark, { x: 247 + dx, y: F + 0.38, z: -74.5 }); }); addBox(245.3, 248.7, F, F + 0.8, -75.1, -73.9);
    [-1.0, 0, 1.0].forEach((dx) => { solid(G.box(0.5, 0.45, 0.5), linen, { x: 247 + dx, y: F + 0.225, z: -73.5 }); solid(G.box(0.5, 0.5, 0.06), linen, { x: 247 + dx, y: F + 0.7, z: -73.27 }); solid(G.box(0.5, 0.45, 0.5), linen, { x: 247 + dx, y: F + 0.225, z: -75.5 }); solid(G.box(0.5, 0.5, 0.06), linen, { x: 247 + dx, y: F + 0.7, z: -75.73 }); });
    addBox(245.7, 248.3, F, F + 0.5, -76, -73.2);
    const art1 = canvasFace(512, 512, (g) => { g.fillStyle = '#e8e2d4'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#ff7a1a'; g.beginPath(); g.arc(256, 256, 150, 0, Math.PI * 2); g.fill(); g.fillStyle = '#121214'; g.fillRect(0, 300, 512, 60); }, { emissive: 0.05 });
    const art2 = canvasFace(512, 512, (g) => { g.fillStyle = '#14161a'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#4fe0a8' : '#ffd040'; g.fillRect(40 + i * 48, 80 + (i % 3) * 60, 28, 300); } }, { emissive: 0.05 });
    scenery(new THREE.PlaneGeometry(2.2, 2.2), art1, { x: W1.x1 - 0.86, y: F + 2.3, z: -73.5, ry: -Math.PI / 2, cast: false }); scenery(new THREE.PlaneGeometry(1.8, 1.8), art2, { x: W1.x1 - 0.86, y: F + 2.1, z: -63.5, ry: -Math.PI / 2, cast: false });
    solid(G.cyl(0.03, 1.8, 8), brass, { x: 238.3, y: F + 0.9, z: -64.5 }); solid(G.cyl(0.25, 0.3, 12), litMat(0xffe2c0, 1.2), { x: 238.3, y: F + 1.85, z: -64.5 });
    for (const x of [240, 246, 252]) solid(G.box(3.0, 0.05, 0.3), warmWhite, { x, y: Y + W1.h - 0.03, z: -70 });
    light(243, Y + 4.2, -70, 0xfff1dc, 10, 15); light(254, Y + 4.2, -72, 0xffe2c0, 8, 12); light(247, Y + 3.4, -50, 0xfff1dc, 8, 12);
    // the bedroom wing: a wide bed, two side tables, a desk with a screen that shows the plant, a rail of kits
    solid(G.box(2.6, 0.5, 2.3), linen, { x: 240, y: F + 0.25, z: -48.5 }); solid(G.box(2.6, 0.9, 0.2), walnut, { x: 240, y: F + 0.45, z: W2.z1 - 0.55 }); addBox(238.7, 241.3, F, F + 0.9, -49.65, W2.z1 - 0.4);
    [238.3, 241.7].forEach((x) => { solid(G.box(0.5, 0.5, 0.5), walnut, { x, y: F + 0.25, z: W2.z1 - 0.8 }); solid(G.cyl(0.12, 0.3, 10), litMat(0xffe2c0, 1.1), { x, y: F + 0.7, z: W2.z1 - 0.8 }); });
    solid(G.box(2.0, 0.06, 0.8), white, { x: 254, y: F + 0.75, z: W2.z1 - 0.9 }); solid(G.box(1.8, 0.7, 0.6), walnut, { x: 254, y: F + 0.38, z: W2.z1 - 0.9 }); addBox(253, 255, F, F + 0.8, W2.z1 - 1.3, W2.z1 - 0.5);
    const screen = canvasFace(512, 288, (g) => { g.fillStyle = '#0a0d12'; g.fillRect(0, 0, 512, 288); g.fillStyle = '#4fe0a8'; g.font = '700 40px Inter, Aspekta, system-ui, sans-serif'; g.textBaseline = 'middle'; g.fillText('PLANT · AT POWER', 28, 60); g.fillStyle = '#fffcf4'; g.font = '500 28px Inter, Aspekta, system-ui, sans-serif'; ['10 MWe to the data hall', 'Outlet 550 °C', 'Payroll running'].forEach((t, i) => g.fillText(t, 28, 130 + i * 44)); }, { emissive: 0.6 });
    scenery(new THREE.PlaneGeometry(1.2, 0.68), screen, { x: 254, y: F + 1.2, z: W2.z1 - 1.15, cast: false });
    solid(G.cyl(0.02, 3.0, 8), galv, { x: 248, y: F + 1.8, z: W2.z1 - 0.7, rz: Math.PI / 2 }); addBox(246.4, 249.6, F, F + 1.9, W2.z1 - 1.0, W2.z1 - 0.4);
    Object.values(OUTFITS).filter((o) => !o.hidden).forEach((o, i) => { const x = 246.9 + i * 0.55; solid(G.box(0.4, 0.5, 0.2), new THREE.MeshStandardMaterial({ color: o.jacket.c, metalness: o.jacket.m || 0, roughness: o.jacket.r || 0.8 }), { x, y: F + 1.5, z: W2.z1 - 0.7 }); });
    for (const x of [240, 248, 254]) solid(G.box(3.0, 0.05, 0.3), warmWhite, { x, y: Y + W2.h - 0.03, z: -50 });
    mapLabels?.push({ name: 'The Ridge', x: 246, z: -62 });
  }

  // ---------------------------------------------------------------- outfits
  /** Merges a posed rig into the static batches. The group is never added to the scene; the hitbox beside it takes the reticle. */
  function bake(root) { root.updateMatrixWorld(true); root.traverse((o) => { if (o.isMesh && o.visible) solid(o.geometry.clone(), o.material, { parent: o }); }); }
  function setMat(m, spec) { if (!m || !spec) return; if (spec.c !== undefined) m.color.setHex(spec.c); if (spec.m !== undefined && 'metalness' in m) m.metalness = spec.m; if (spec.r !== undefined && 'roughness' in m) m.roughness = spec.r; }
  function applyOutfitTo(r, o) {
    const m = r.mats; if (!m) return;
    setMat(m.hivis, o.jacket); setMat(m.shirt, o.shirt); setMat(m.denim, o.pants); setMat(m.boot, o.boots); setMat(m.hat, o.hat || OUTFITS.hivis.hat);
    if (m.reflect) { m.reflect.color.setHex(o.stripeColor || 0xd9d9d9); m.reflect.emissive?.setHex(o.stripeColor ? 0x6a6040 : 0x9a9a9a); }
    r.stripes?.forEach((s) => { s.visible = !!o.stripes; }); r.hats?.forEach((h) => { h.visible = !o.nohat; });
    if (r.hair) { r.hair.visible = !!o.nohat; if (o.hair) { if (r.hair.material === m.boot) r.hair.material = r.hair.material.clone(); setMat(r.hair.material, o.hair); } }
  }
  function wear(id) { const o = OUTFITS[id]; if (!o || !rig) return; S.outfit = id; applyOutfitTo(rig, o); H.save?.('outfit', id); }

  // ---------------------------------------------------------------- cars you own
  function spawnCar(id, at) {
    const c = CARS[id]; if (!c || S.cars[id]) return S.cars[id];
    const p = at || S.carPos[id] || lotSlot(id);
    const v = makeCar({ x: p.x, z: p.z, yaw: p.yaw ?? Math.PI / 2, color: c.color, kind: c.kind, name: c.name, top: c.top, accel: c.accel, drivable: true });
    v.storeId = id; S.cars[id] = v; return v;
  }
  function lotSlot(id) { const i = Object.keys(CARS).indexOf(id); return { x: 161.5, z: -137 + i * 4, yaw: Math.PI / 2 }; }
  function moveCar(v, p) { v.x = p.x; v.z = p.z; v.yaw = p.yaw ?? v.yaw; v.y = terrainY(v.x, v.z); v.speed = 0; v.group.position.set(v.x, v.y, v.z); v.group.rotation.y = v.yaw + Math.PI / 2; if (v.box) { const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), hl = v.length / 2 + 0.1, hw = v.width / 2 + 0.1, ex = Math.abs(fx) * hl + Math.abs(fz) * hw, ez = Math.abs(fz) * hl + Math.abs(fx) * hw; v.box.x0 = v.x - ex; v.box.x1 = v.x + ex; v.box.z0 = v.z - ez; v.box.z1 = v.z + ez; v.box.y0 = v.y; v.box.y1 = v.y + 1.4; } }
  function onVehicleExit(v) { if (!v?.storeId) return; S.carPos[v.storeId] = { x: v.x, z: v.z, yaw: v.yaw }; H.save?.('cars', S.carPos); }
  /** Writes every owned car's position, so a car you were still driving when the page closed is where you left it. */
  function saveCars() { let any = false; for (const [id, v] of Object.entries(S.cars)) { const p = S.carPos[id]; if (!p || Math.abs(p.x - v.x) > 0.05 || Math.abs(p.z - v.z) > 0.05) { S.carPos[id] = { x: v.x, z: v.z, yaw: v.yaw }; any = true; } } if (any) H.save?.('cars', S.carPos); }
  function callCars() { const here = S.owned.has('house') ? [{ x: 221, z: -55.5, yaw: 0 }, { x: 224, z: -49, yaw: 0 }, { x: 227, z: -43, yaw: 0 }] : null; Object.keys(S.cars).forEach((id, i) => { const p = here ? here[i % 3] : lotSlot(id); moveCar(S.cars[id], p); S.carPos[id] = p; }); H.save?.('cars', S.carPos); }

  // ---------------------------------------------------------------- buying
  function ownsAnyOutfit() { return [...S.owned].some((k) => OUTFITS[k]); }
  function ownsAnyCar() { return [...S.owned].some((k) => CARS[k]); }
  function buy(id) {
    const { toast, audio, objectives, walk } = H;
    const o = OUTFITS[id], c = CARS[id], isHouse = id === 'house', isRights = id === 'rights';
    const price = o ? o.price : c ? c.price : isHouse ? ESTATE.price : isRights ? RIGHTS_PRICE : 0;
    const name = o ? o.name : c ? c.name : isHouse ? ESTATE.name : 'Reactor rights';
    if (S.owned.has(id) || (o && !o.price && !o.hidden)) { if (o) { wear(id); toast(`<b>${o.name}</b> · wearing it.`, true); audio.click(); renderShop(); } else if (c) { callCars(); toast(`<b>${c.name}</b> · parked ${S.owned.has('house') ? 'under the carport at The Ridge' : 'outside the store'}.`, true); audio.click(); } return true; }
    if (quests.cash < price) { toast(`<b>${name}</b> is ${money(price)}. You have ${money(quests.cash)}. ${money(price - quests.cash)} to go.`); shake(); audio.click(); return true; }
    quests.addCash(-price, name); S.owned.add(id); H.save?.('owned', [...S.owned]); audio.chime?.();
    if (o) { wear(id); toast(`<b>${o.name}</b> · ${money(price)}. Wearing it. Press V to see yourself.`, true); objectives.complete('outfit'); }
    else if (c) { spawnCar(id, lotSlot(id)); toast(`<b>${c.name}</b> · ${money(price)}. Parked outside the front door. Press E at the car to drive.`, true); objectives.complete('car'); }
    else if (isHouse) { walk.grant('deed'); H.saveInv?.(); toast(`<b>${ESTATE.name} is yours</b> · ${money(price)}. The gate and the doors open for you now. It is on the rise behind town, past the water tower.`, true); objectives.complete('house'); H.gain?.('Deed · The Ridge', 'item'); }
    else if (isRights) { becomeOwner(); toast(`<b>You own the plant.</b> ${money(price)}. Its revenue is yours now, $25,000 a second at full power. The hat is gold.`, true); objectives.complete('rights'); }
    H.analytics?.event('buy/' + id); renderShop(); return true;
  }
  function becomeOwner() { S.owner = true; H.save?.('owner', true); S.owned.add('boss'); H.save?.('owned', [...S.owned]); wear('boss'); H.onOwner?.(); const el = $('#wCash'); if (el) el.dataset.owner = '1'; const b = $('#ownerBanner'); if (b) { b.classList.remove('hidden'); requestAnimationFrame(() => b.classList.add('show')); setTimeout(() => { b.classList.remove('show'); setTimeout(() => b.classList.add('hidden'), 600); }, 6000); } }
  function shake() { const b = $('#shop .shopBox'); if (!b) return; b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }

  // ---------------------------------------------------------------- the shop panel
  function openShop(focus) { const el = $('#shop'); if (!el) return; S.open = true; S.focus = focus || null; el.classList.remove('hidden'); document.body.classList.add('keypadOpen'); if (document.pointerLockElement) document.exitPointerLock(); if (H.walk) H.walk.state.frozen = true; renderShop(); if (focus) setTimeout(() => el.querySelector(`[data-id="${focus}"]`)?.scrollIntoView({ block: 'center' }), 30); }
  function closeShop() { const el = $('#shop'); if (!el) return; S.open = false; el.classList.add('hidden'); document.body.classList.remove('keypadOpen'); if (H.walk) H.walk.state.frozen = false; }
  function row(id, name, blurb, price, extra = '') {
    const owned = S.owned.has(id) || (OUTFITS[id] && !OUTFITS[id].price);
    const o = OUTFITS[id]; let btn;
    if (owned) btn = o ? (S.outfit === id ? '<span class="own">Wearing</span>' : '<button class="buy wearBtn" type="button">Wear</button>') : CARS[id] ? '<button class="buy callBtn" type="button">Call it</button>' : '<span class="own">Yours</span>';
    else btn = quests.cash >= price ? '<button class="buy" type="button">Buy</button>' : `<button class="buy short" type="button">Need ${money(price - quests.cash)} more</button>`;
    return `<div class="shopItem${S.focus === id ? ' focus' : ''}${owned ? ' owned' : ''}" data-id="${id}">${extra}<div class="si"><b>${name}</b><span>${blurb}</span></div><div class="price">${price ? money(price) : 'Free'}</div>${btn}</div>`;
  }
  function renderShop() {
    const body = $('#shopBody'); if (!body) return;
    $('#shopCash').textContent = money(quests.cash);
    let h = '<h4>Outfitters</h4>';
    for (const [id, o] of Object.entries(OUTFITS)) { if (o.hidden && !S.owned.has(id)) continue; h += row(id, o.name, o.blurb, o.price, `<span class="swatch" style="--c:${o.swatch}"></span>`); }
    h += '<h4>Motors</h4>'; for (const [id, c] of Object.entries(CARS)) h += row(id, c.name, c.blurb, c.price, `<span class="swatch car" style="--c:#${c.color.toString(16).padStart(6, '0')}"></span>`);
    h += '<h4>Realty</h4>' + row('house', ESTATE.name, 'One walled estate on the rise above town. A pavilion, a pool, a terrace, a carport. Locked until it is yours.', ESTATE.price, '<span class="swatch house"></span>');
    h += '<h4>The plant</h4>' + row('rights', 'Reactor rights', 'The deed to the microreactor and its revenue: $25,000 a second at full power. The hat turns gold. You win.', RIGHTS_PRICE, '<span class="swatch rights"></span>');
    body.innerHTML = h;
    body.querySelectorAll('.shopItem').forEach((el) => { const b = el.querySelector('button.buy'); if (b) b.addEventListener('click', () => buy(el.dataset.id)); });
  }

  // ---------------------------------------------------------------- hooks the host calls
  const OBJ = [
    { id: 'shop', name: 'Find the Critical Mass store', secret: true, test: (p) => p.x > BS.x0 - 9 && p.x < BS.x1 + 1 && p.z > BS.z0 - 1 && p.z < BS.z1 + 1 },
    { id: 'outfit', name: 'Buy an outfit at Critical Mass', secret: true },
    { id: 'car', name: 'Buy a car at Critical Mass', secret: true },
    { id: 'house', name: 'Buy The Ridge', secret: true },
    { id: 'rights', name: 'Buy the reactor rights', secret: true },
  ];
  function label(t) {
    if (t.use === 'shop') return ['Critical Mass · sales desk', 'Shop'];
    if (t.use === 'lounge') return ['Sunbed', 'Lie down'];
    if (t.use === 'shopitem') { const id = t.object?.userData?.shopId; const price = OUTFITS[id]?.price ?? CARS[id]?.price ?? (id === 'house' ? ESTATE.price : RIGHTS_PRICE); const owned = S.owned.has(id) || (OUTFITS[id] && !OUTFITS[id].price); return [t.object?.userData?.name || id, owned ? (OUTFITS[id] ? (S.outfit === id ? 'Wearing' : 'Wear') : 'Yours') : money(price)]; }
    return null;
  }
  function interact(t) {
    if (t.use === 'shop') { openShop(); H.audio?.click(); return true; }
    if (t.use === 'lounge') { const u = t.object.userData, ry = u.ry; // lie with your head at the backrest, looking down the bed toward the sun
      H.walk.rest({ x: u.lx - Math.sin(ry) * 0.45, y: u.ly + 0.36, z: u.lz - Math.cos(ry) * 0.45, yaw: ry + Math.PI, pitch: 0.2, eye: 0.42, exit: { x: u.lx + Math.sin(ry) * 1.7, y: u.ly, z: u.lz + Math.cos(ry) * 1.7 } }); // you get up at the foot of the bed, clear of the next one
      H.toast?.('<b>Sunbed</b> · lying back. The sun is going down. Look around with the mouse. E to get up.', true); H.analytics?.event('sunbed'); return true; }
    if (t.use === 'shopitem') { openShop(t.object?.userData?.shopId); H.audio?.click(); return true; }
    return false;
  }
  function update(dt) { S.tick += dt; for (const { v } of S.showroom) v.group.rotation.y = S.tick * 0.25 + Math.PI; S.saveT = (S.saveT || 0) + dt; if (S.saveT > 10) { S.saveT = 0; if (H.walk?.state.vehicle?.storeId) saveCars(); } }
  /** The two gate leaves move together: open one and the other follows. */
  function onDoor(d, opening) { if (!S.gates || !S.gates.includes(d)) return; for (const g of S.gates) if (g !== d) { g.target = opening ? 1 : 0; g.tOpen = d.tOpen; } }
  function lockedToast(door) { if (door?.lock !== 'deed') return false; H.toast?.(`Locked. <b>${ESTATE.name}</b> is for sale at the Critical Mass store, next to the Half-Life Mart. ${money(ESTATE.price)}.`); return true; }
  /** Host hooks: walk, toast, audio, objectives, gain, save(k, v), saveInv, analytics, onOwner, saved { owned, outfit, owner, cars }. */
  function bind(h) {
    Object.assign(H, h);
    const sv = h.saved || {};
    S.owned = new Set(Array.isArray(sv.owned) ? sv.owned : []); S.carPos = sv.cars && typeof sv.cars === 'object' ? sv.cars : {}; S.owner = !!sv.owner;
    if (S.owner) { S.owned.add('boss'); const el = $('#wCash'); if (el) el.dataset.owner = '1'; }
    const outfit = typeof sv.outfit === 'string' && OUTFITS[sv.outfit] && (S.owned.has(sv.outfit) || !OUTFITS[sv.outfit].price) ? sv.outfit : 'hivis'; wear(outfit);
    for (const id of Object.keys(CARS)) if (S.owned.has(id)) spawnCar(id);
    if (S.owned.has('house') && !H.walk.has('deed')) H.walk.grant('deed');
    $('#shopClose')?.addEventListener('click', closeShop);
  }
  buildStore(); buildEstate(); flush();
  return { objectives: OBJ, places, label, interact, update, bind, openShop, closeShop, buy, wear, lockedToast, onDoor, onVehicleExit, saveCars, callCars, state: S, OUTFITS, CARS, ESTATE, RIGHTS_PRICE, BS, PD, W1 };
}
