// secrets.js: hidden places far from the plant. None of them is on the map or in the tour.
// The full fuel chain: a uranium mine in a hill to the south-east, a mill beside it, an enrichment hall
// in the north, a fuel fabrication bench, and a fuel transfer port on the silo top. An old pool reactor
// in a bunker to the west, with a vault. Server halls inside the data hall.
import * as THREE from 'three';

export function createSecrets(ctx) {
  const { scene, M, G, mat, scenery, addBox, addCyl, addRing, addSurf, makeDoor, doorLeaf, terrainY, halo, litMat, TX, withSet, tiled, texChainlink, occluders, INDOORS, HARD, DETAIL, rig, wetMats, MOD_Y, dc } = ctx;
  const S = { stock: { ore: 0, cake: 0, haleu: 0, fuel: 0 }, run: null, nodes: [], drums: [], lights: [], pool: null, cascade: null, canister: null, assembly: null, portLid: null, pick: null, found: new Set() };
  const H = {}; // host hooks, set by bind()
  const SKIP = new Set((new URLSearchParams(location.search).get('skip') || '').split(',')); // ?skip=mine,mill,enr,port,bunker,dc for diagnosis
  const rad = THREE.MathUtils.degToRad;

  // ---------------------------------------------------------------- materials
  const rock = mat(withSet(TX.concrete, 3, 3, { color: 0x4f4439, metalness: 0, normalScale: 1.4 }));
  const hillRock = mat(withSet(TX.concrete, 1, 1, { color: 0x55493d, metalness: 0, normalScale: 1.4 }));
  const rockDark = mat(withSet(TX.concrete, 2, 2, { color: 0x2e2822, metalness: 0, normalScale: 1.2 }));
  const dirt = mat(withSet(TX.concrete, 6, 6, { color: 0x6e5a44, metalness: 0, normalScale: 0.9 }));
  const timber = mat(withSet(TX.paint, 1, 4, { color: 0x6b4a2c, metalness: 0, normalScale: 0.6 }));
  const plank = mat(withSet(TX.paint, 4, 1, { color: 0x7c5a38, metalness: 0, normalScale: 0.5 }));
  const rust = mat(withSet(TX.galv, 2, 2, { color: 0x6e4a33, metalness: 0.6, normalScale: 0.7 }));
  const galv = M.galv(), dark = M.steelPaint(0x30363c), concrete = M.concrete(0x8f8a80), concreteOld = M.concrete(0x7a756c, 3, 3), panel = M.panel(0xb3b8bd, 10, 3), lit = litMat();
  const yellow = M.steelPaint(0xd9b23a), white = M.steelPaint(0xd8dadc), steel = M.steel();
  const ore = mat({ color: 0x2a2616, metalness: 0.35, roughness: 0.45, emissive: 0xb8ff2a, emissiveIntensity: 0.9 });
  const oreDead = mat({ color: 0x26221a, metalness: 0.2, roughness: 0.9 });
  const cake = mat({ color: 0xe0b31e, metalness: 0.05, roughness: 0.8 });
  const glass = M.glass();
  const cherenkov = new THREE.MeshPhysicalMaterial({ color: 0x1a9fd8, metalness: 0.1, roughness: 0.08, transparent: true, opacity: 0.62, emissive: 0x1aa8ff, emissiveIntensity: 0.55, depthWrite: false, normalMap: tiled(TX.water, 4, 3), normalScale: new THREE.Vector2(0.25, 0.25) });
  cherenkov.userData.keepDouble = true;
  const coreGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x9fe6ff).multiplyScalar(2.6) });
  const ingotMat = mat({ color: 0x3b3f44, metalness: 0.95, roughness: 0.3, emissive: 0x6fe84a, emissiveIntensity: 0.35 });

  // ---------------------------------------------------------------- small builders
  /** Sign on two posts. Weathered wood or steel. */
  function sign(x, z, ry, title, lines, { w = 3.6, wood = false, y = 1.6 } = {}) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 400; const g = c.getContext('2d');
    g.fillStyle = wood ? '#3a2a1a' : '#0d0a05'; g.fillRect(0, 0, 1024, 400); g.strokeStyle = wood ? 'rgba(230,200,150,0.5)' : 'rgba(255,252,244,0.35)'; g.lineWidth = 4; g.strokeRect(22, 22, 980, 356);
    g.fillStyle = wood ? '#f0dcb4' : '#fffcf4'; g.font = '600 62px Inter, Aspekta, system-ui, sans-serif'; g.textBaseline = 'middle'; g.fillText(title, 56, 120);
    g.fillStyle = wood ? '#c8b088' : '#9a9b9f'; g.font = '500 36px Inter, Aspekta, system-ui, sans-serif'; (Array.isArray(lines) ? lines : [lines]).forEach((line, i) => g.fillText(line, 58, 212 + i * 56));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const gy = terrainY(x, z);
    const grp = new THREE.Group(); grp.position.set(x, gy, z); grp.rotation.y = ry; scene.add(grp);
    const h = w * 0.39;
    [-w / 2 + 0.3, w / 2 - 0.3].forEach((dx) => scenery(wood ? G.box(0.12, y + h / 2, 0.12) : G.cyl(0.05, y + h / 2, 10), wood ? timber : galv, { parent: grp, x: dx, y: (y + h / 2) / 2 }));
    scenery(G.box(w, h, 0.1), wood ? plank : M.steelPaint(0x1a1612), { parent: grp, y });
    scenery(new THREE.PlaneGeometry(w - 0.2, h - 0.2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, metalness: 0.05, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: wood ? 0.08 : 0.22 }), { parent: grp, y, z: 0.06, cast: false });
    const bx = Math.abs(Math.cos(ry)) * w / 2 + 0.1, bz = Math.abs(Math.sin(ry)) * w / 2 + 0.1; addBox(x - bx, x + bx, gy, gy + y + h / 2 + 0.2, z - bz, z + bz);
    return grp;
  }
  /** Small wall plaque with a paragraph of text. Returns the mesh. */
  function plaque(x, y, z, ry, title, lines, w = 1.6) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 640; const g = c.getContext('2d');
    g.fillStyle = '#d8cfbd'; g.fillRect(0, 0, 1024, 640); g.strokeStyle = 'rgba(60,40,20,0.5)'; g.lineWidth = 6; g.strokeRect(20, 20, 984, 600);
    g.fillStyle = '#2b2218'; g.font = '700 54px Inter, Aspekta, system-ui, sans-serif'; g.textBaseline = 'top'; g.fillText(title, 56, 54);
    g.font = '500 36px Inter, Aspekta, system-ui, sans-serif'; lines.forEach((line, i) => g.fillText(line, 56, 150 + i * 52));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = scenery(new THREE.PlaneGeometry(w, w * 0.625), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, metalness: 0 }), { x, y, z, ry });
    m.userData.use = 'read'; m.userData.text = `<b>${title}</b> · ${lines.join(' ')}`; return m;
  }
  /** A hill or mound: a height field on the flat pad, solid to walk against, with a gap for the entrance. */
  function mound(cx, cz, R, Hm, material, gapAngle, gapHalf, slotHalf, uvScale) {
    const n = 48, size = R * 2.3, g = new THREE.PlaneGeometry(size, size, n, n); g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position, uv = g.attributes.uv, ga = Math.cos(gapAngle), gb = Math.sin(gapAngle);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x);
      const q = Math.max(0, 1 - (r / R) * (r / R));
      const rough = 1 + 0.08 * Math.sin(a * 5 + r * 0.6) + 0.06 * Math.sin(a * 9 - r * 0.9) + 0.05 * Math.sin(r * 2.1 + a);
      pos.setY(i, Hm * Math.pow(q, 1.4) * rough + 0.03);
      uv.setXY(i, uv.getX(i) * uvScale, uv.getY(i) * uvScale);
    }
    // cut the entrance slot out of the shell: from the edge in to half the radius, a little wider than the tunnel.
    // The shell is two-sided, so the gaps beside the tunnel show dark rock, never sky.
    const idx = g.getIndex(), keep = [];
    for (let i = 0; i < idx.count; i += 3) {
      let ax = 0, az = 0; for (let k = 0; k < 3; k++) { const v = idx.getX(i + k); ax += pos.getX(v) / 3; az += pos.getZ(v) / 3; }
      const along = ax * ga + az * gb, side = Math.abs(-ax * gb + az * ga);
      if (along > R * 0.5 && side < slotHalf) continue;
      keep.push(idx.getX(i), idx.getX(i + 1), idx.getX(i + 2));
    }
    g.setIndex(keep); g.computeVertexNormals();
    material.side = THREE.DoubleSide; material.userData.keepDouble = true;
    const m = new THREE.Mesh(g, material); m.position.set(cx, 0, cz); m.receiveShadow = true; m.castShadow = true; m.layers.enable(1); scene.add(m); occluders.push(m);
    addRing(cx, cz, R * 0.9, R * 0.93, 0, Hm + 2, [gapAngle, gapHalf]);
    return m;
  }
  /** A dirt track that follows the ground between waypoints. */
  function track(pts, w, material) {
    const verts = [], uvs = [], idx = []; let s = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.ceil(len / 2.5));
      const nx = -(z1 - z0) / len, nz = (x1 - x0) / len;
      for (let k = 0; k <= n; k++) {
        if (i > 0 && k === 0) continue;
        const t = k / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, d = s + len * t;
        for (const side of [-1, 1]) { const px = x + nx * side * w / 2, pz = z + nz * side * w / 2; verts.push(px, terrainY(px, pz) + 0.08, pz); uvs.push(side * 0.5 + 0.5, d / 4); }
      }
      s += len;
    }
    const rows = verts.length / 6;
    for (let r = 0; r < rows - 1; r++) { const a = r * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, material); m.receiveShadow = true; m.layers.enable(1); scene.add(m); return m;
  }
  /** Hollow room: floor slab, four walls with optional openings, ceiling. Openings: [{wall:'n'|'s'|'e'|'w', a0, a1, y1}]. */
  function room(x0, x1, z0, z1, y0, h, wallMat, floorMat, ceilMat, openings = [], thick = 0.5) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    scenery(G.box(x1 - x0 + thick * 2, 0.12, z1 - z0 + thick * 2), floorMat, { x: cx, y: y0 + 0.04, z: cz, cast: false }); addSurf(x0 - thick, x1 + thick, z0 - thick, z1 + thick, y0 + 0.1);
    if (ceilMat) scenery(G.box(x1 - x0 + thick * 2, thick, z1 - z0 + thick * 2), ceilMat, { x: cx, y: y0 + h + thick / 2, z: cz, cast: false });
    const seg = (axis, a0, a1, c, y1a, y1b) => { // a wall piece along axis at coordinate c between a0..a1, from y0 to y1
      if (a1 - a0 < 0.02 || y1b - y1a < 0.02) return;
      if (axis === 'x') { scenery(G.box(a1 - a0, y1b - y1a, thick), wallMat, { x: (a0 + a1) / 2, y: (y1a + y1b) / 2, z: c }); addBox(a0, a1, y1a, y1b, c - thick / 2, c + thick / 2); }
      else { scenery(G.box(thick, y1b - y1a, a1 - a0), wallMat, { x: c, y: (y1a + y1b) / 2, z: (a0 + a1) / 2 }); addBox(c - thick / 2, c + thick / 2, y1a, y1b, a0, a1); }
    };
    const walls = [['n', 'x', x0 - thick, x1 + thick, z0 - thick / 2], ['s', 'x', x0 - thick, x1 + thick, z1 + thick / 2], ['w', 'z', z0, z1, x0 - thick / 2], ['e', 'z', z0, z1, x1 + thick / 2]];
    for (const [id, axis, a0, a1, c] of walls) {
      const ops = openings.filter((o) => o.wall === id).sort((p, q) => p.a0 - q.a0); let a = a0;
      for (const o of ops) { seg(axis, a, o.a0, c, y0, y0 + h); seg(axis, o.a0, o.a1, c, y0 + (o.y1 ?? 2.4), y0 + h); a = o.a1; }
      seg(axis, a, a1, c, y0, y0 + h);
    }
  }
  /** An unseen box that catches the reticle for a small item. */
  const ghostMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  function hitbox(x, y, z, w, h, d, data) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), ghostMat); m.position.set(x, y, z); Object.assign(m.userData, data); scene.add(m); occluders.push(m); return m; }
  function lampBox(x, y, z, r = 1.6, hex = 0xffd9a4) { scenery(G.box(0.28, 0.1, 0.18), lit, { x, y, z, cast: false }); halo(x, y - 0.08, z, r, hex); }
  const light = (x, y, z, hex, i, d) => { if (SKIP.has('light')) return null; const l = new THREE.PointLight(hex, 0, d, 2); l.position.set(x, y, z); l.userData.on = i; scene.add(l); S.lights.push(l); return l; };

  // ================================================================ 1. the uranium mine
  const MINE = { cx: 214, cz: 152, R: 20, H: 9.5, tz: 152, x0: 195, x1: 215.5, w: 3.6, h: 3.3 };
  if (!SKIP.has('mine')) (function buildMine() {
    const { cx, cz, R, H: Hm, tz, x0, x1, w, h } = MINE;
    // the track from the highway shoulder
    track([[163, 40], [172, 82], [178, 122], [190, 149], [196, 152]], 4.2, dirt);
    track([[196, 152], [185.5, 151.5]], 3.4, dirt);
    mound(cx, cz, R, Hm, hillRock, Math.PI, 0.13, 3.2, 7.5);
    // the drift: floor, walls, ceiling
    const zl = tz - w / 2, zr = tz + w / 2;
    scenery(G.box(x1 - x0 + 0.6, 0.12, w + 1), rockDark, { x: (x0 + x1) / 2, y: 0.06, z: tz, cast: false }); addSurf(x0 - 0.3, x1 + 0.3, zl - 0.5, zr + 0.5, 0.12);
    scenery(G.box(x1 - x0, h + 0.6, 0.6), rock, { x: (x0 + x1) / 2, y: h / 2 - 0.2, z: zl - 0.3 }); addBox(x0, x1, 0, h + 0.4, zl - 0.6, zl);
    scenery(G.box(x1 - x0, h + 0.6, 0.6), rock, { x: (x0 + x1) / 2, y: h / 2 - 0.2, z: zr + 0.3 }); addBox(x0, x1, 0, h + 0.4, zr, zr + 0.6);
    scenery(G.box(x1 - x0 + 0.6, 1.3, w + 1.2), rock, { x: (x0 + x1) / 2, y: h + 0.65, z: tz, cast: false });
    // the ore chamber at the end
    const CH = { x0: x1, x1: 225.5, z0: 147.5, z1: 156.5, h: 4.1 };
    room(CH.x0, CH.x1, CH.z0, CH.z1, 0, CH.h, rock, rockDark, rock, [{ wall: 'w', a0: zl, a1: zr, y1: h }], 0.6);
    // timber sets every 3 m, caged lamps on every other cap
    for (let x = x0 + 1.2; x < x1; x += 3) {
      [zl + 0.25, zr - 0.25].forEach((z) => { scenery(G.box(0.22, h - 0.1, 0.22), timber, { x, y: (h - 0.1) / 2 + 0.12, z }); addBox(x - 0.11, x + 0.11, 0, h, z - 0.11, z + 0.11); });
      scenery(G.box(0.26, 0.24, w), timber, { x, y: h - 0.08, z: tz, cast: false });
      if (Math.round((x - x0 - 1.2) / 3) % 2 === 0) lampBox(x, h - 0.28, tz, 1.3, 0xffd9a4);
    }
    lampBox(220, CH.h - 0.2, 150, 1.4); lampBox(220, CH.h - 0.2, 154, 1.4);
    if (DETAIL === 2) light(220, 2.6, 152, 0xcfff6a, 5, 13);
    // rails: two bars and sleepers from the yard to the chamber
    const sleepers = []; for (let x = 186; x < 224; x += 0.8) sleepers.push(new THREE.Matrix4().makeTranslation(x, 0.16, tz));
    { const im = new THREE.InstancedMesh(G.box(0.22, 0.08, 1.4), timber, sleepers.length); sleepers.forEach((m, i) => im.setMatrixAt(i, m)); im.receiveShadow = true; scene.add(im); }
    [tz - 0.45, tz + 0.45].forEach((z) => scenery(G.box(38, 0.06, 0.06), rust, { x: 205, y: 0.23, z, cast: false }));
    // ore cart on the rails outside, and one tipped by the chamber
    const cart = (x, z, ry, full) => { const g = new THREE.Group(); g.position.set(x, 0.2, z); g.rotation.y = ry; scene.add(g);
      scenery(G.box(1.5, 0.7, 1.0), rust, { parent: g, y: 0.65 }); scenery(G.box(1.6, 0.06, 1.1), rust, { parent: g, y: 1.02, cast: false });
      [[-0.5, -0.48], [0.5, -0.48], [-0.5, 0.48], [0.5, 0.48]].forEach(([dx, dz]) => scenery(G.cyl(0.16, 0.08, 14), dark, { parent: g, x: dx, y: 0.16, z: dz, rx: Math.PI / 2 }));
      if (full) scenery(G.box(1.3, 0.3, 0.8), rockDark, { parent: g, y: 1.1, cast: false });
      const bx = Math.abs(Math.cos(ry)) * 0.8 + Math.abs(Math.sin(ry)) * 0.55, bz = Math.abs(Math.sin(ry)) * 0.8 + Math.abs(Math.cos(ry)) * 0.55; addBox(x - bx, x + bx, 0, 1.3, z - bz, z + bz); };
    cart(190, tz, 0, true); cart(222, 150.2, 0, false);
    // ore faces: glowing nodules on the chamber walls and two along the drift
    const node = (x, y, z, ry, n = 6) => {
      const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
      const base = scenery(G.sphere(0.42, 10), rockDark, { parent: g, z: -0.1 }); base.scale.set(1.3, 0.9, 0.7);
      const crystals = [];
      for (let i = 0; i < n; i++) { const c = scenery(new THREE.OctahedronGeometry(0.11 + Math.random() * 0.09), ore, { parent: g, x: (Math.random() - 0.5) * 0.7, y: (Math.random() - 0.5) * 0.45, z: 0.12 + Math.random() * 0.1, rx: Math.random() * 3, ry: Math.random() * 3 }); crystals.push(c); }
      const hit = { hits: 3, crystals, group: g };
      [base, ...crystals].forEach((m) => { m.userData.use = 'ore'; m.userData.useDist = 3.2; m.userData.node = hit; });
      S.nodes.push(hit); return hit;
    };
    node(206, 1.5, zl + 0.1, 0); node(211.5, 1.9, zr - 0.1, Math.PI);
    node(218, 1.4, CH.z0 + 0.25, 0); node(222.5, 2.2, CH.z0 + 0.25, 0); node(225.2, 1.6, 151, -Math.PI / 2); node(225.2, 2.4, 154.5, -Math.PI / 2); node(221, 1.3, CH.z1 - 0.25, Math.PI); node(217, 2.5, CH.z1 - 0.25, Math.PI);
    // portal frame, claim sign, tool shed with the pickaxe, spoil heap, barrel
    [zl - 0.55, zr + 0.55].forEach((z) => scenery(G.box(0.45, h + 0.5, 0.45), timber, { x: x0 - 0.2, y: (h + 0.5) / 2, z }));
    scenery(G.box(0.5, 0.5, w + 2.2), timber, { x: x0 - 0.2, y: h + 0.45, z: tz });
    sign(x0 - 2.5, tz - 4.2, rad(-90), 'CLAIM No. 92', ['Uranium. Adit and mill.', 'Hard hats past this point.'], { w: 3.2, wood: true });
    sign(166, 46, rad(-105), 'MINE ROAD', ['Private track. 2 km to the claim.'], { w: 3.0, wood: true, y: 1.5 });
    { const hx = 192, hz = 158; // open-front tool shed
      scenery(G.box(3.2, 0.1, 2.4), plank, { x: hx, y: 0.05, z: hz, cast: false }); addSurf(hx - 1.6, hx + 1.6, hz - 1.2, hz + 1.2, 0.1);
      scenery(G.box(3.2, 2.4, 0.1), plank, { x: hx, y: 1.3, z: hz + 1.2 }); addBox(hx - 1.6, hx + 1.6, 0, 2.5, hz + 1.1, hz + 1.3);
      [[hx - 1.55, hz - 1.1], [hx + 1.55, hz - 1.1]].forEach(([x, z]) => { scenery(G.box(0.14, 2.6, 0.14), timber, { x, y: 1.3, z }); addBox(x - 0.07, x + 0.07, 0, 2.6, z - 0.07, z + 0.07); });
      [[hx - 1.55, hz + 1.1], [hx + 1.55, hz + 1.1]].forEach(([x, z]) => scenery(G.box(0.14, 2.6, 0.14), timber, { x, y: 1.3, z }));
      scenery(G.box(3.6, 0.08, 2.9), plank, { x: hx, y: 2.62, z: hz, rx: 0.08 });
      scenery(G.box(2.4, 0.08, 0.7), plank, { x: hx, y: 0.95, z: hz + 0.75 }); addBox(hx - 1.2, hx + 1.2, 0, 0.98, hz + 0.4, hz + 1.1);
      lampBox(hx, 2.45, hz, 1.2);
      // the pickaxe on the bench
      const pk = new THREE.Group(); pk.position.set(hx - 0.3, 1.03, hz + 0.75); pk.rotation.set(0, 0, Math.PI / 2); scene.add(pk);
      const handle = scenery(G.cyl(0.022, 0.85, 8), timber, { parent: pk, y: -0.42 }); const head = scenery(G.box(0.5, 0.06, 0.06), dark, { parent: pk, y: -0.8 });
      [handle, head].forEach((m) => { m.userData.item = 'pickaxe'; });
      const pkBox = hitbox(hx + 0.1, 1.08, hz + 0.75, 1.0, 0.3, 0.4, { item: 'pickaxe' }); S.pick = pk; S.pickBox = pkBox;
      // a shovel, a lamp and a helmet for company
      scenery(G.cyl(0.018, 1.2, 8), timber, { parent: null, x: hx - 1.3, y: 0.62, z: hz + 1.0, rz: 0.2 }); scenery(G.box(0.22, 0.3, 0.02), dark, { x: hx - 1.42, y: 0.16, z: hz + 1.0, cast: false });
      scenery(G.sphere(0.14, 12), M.ceramic(0xe3b32a), { x: hx - 0.6, y: 1.12, z: hz + 0.8 });
    }
    { const sx = 203, sz = 164; const heap = scenery(G.cyl(3.4, 2.6, 18, 0.4), rockDark, { x: sx, y: 1.3, z: sz }); heap.scale.set(1.6, 1, 1.2); addCyl(sx, sz, 4.6, 0, 2.2); }
    scenery(G.cyl(0.32, 0.9, 16), rust, { x: 199, y: 0.45, z: 157 }); addCyl(199, 157, 0.36, 0, 0.9);
    // the ore bin: a timber hopper on a trestle by the track end, a hint of where the ore goes
    scenery(G.box(2.2, 1.6, 2.0), plank, { x: 186, y: 2.2, z: 155.5 }); [[-0.9, -0.8], [0.9, -0.8], [-0.9, 0.8], [0.9, 0.8]].forEach(([dx, dz]) => scenery(G.box(0.16, 1.5, 0.16), timber, { x: 186 + dx, y: 0.75, z: 155.5 + dz })); addBox(184.8, 187.2, 0, 3.1, 154.4, 156.6);
    HARD.push([x0 - 0.5, 226, 147, 157]); // the mine stays out of INDOORS so the headlamp keeps its full beam underground
    if (DETAIL === 2) light(204, 2.9, tz, 0xffd9a4, 4, 11);
  })();

  // ================================================================ 2. the mill: ore to yellowcake
  const MILL = { x: 176, z: 151 };
  if (!SKIP.has('mill')) (function buildMill() {
    const { x, z } = MILL;
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(18, 13), new THREE.MeshPhysicalMaterial(withSet(TX.concrete, 7, 5, { color: 0x85827a, roughness: 1, normalScale: 0.7 }))); pad.rotation.x = -Math.PI / 2; pad.position.set(x, 0.02, z); pad.receiveShadow = true; pad.layers.enable(1); wetMats.push(pad.material); scene.add(pad);
    HARD.push([x - 9, x + 9, z - 6.5, z + 6.5]);
    // feed hopper (the station), the crusher on a frame, a belt up to the leach tanks
    const feed = scenery(G.cyl(0.35, 1.2, 4, 1.1), rust, { x: x + 6, y: 0.9, z: z + 0.5, ry: Math.PI / 4 }); feed.userData.use = 'mill'; feed.userData.useDist = 3.8; addCyl(x + 6, z + 0.5, 1.15, 0, 1.5);
    scenery(G.box(1.2, 0.08, 1.2), dark, { x: x + 6, y: 1.5, z: z + 0.5, cast: false });
    scenery(G.box(2.0, 1.4, 1.6), M.steelPaint(0x4f5a66), { x: x + 3.2, y: 1.8, z: z + 0.5 }); addBox(x + 2.2, x + 4.2, 0, 2.5, z - 0.3, z + 1.3);
    [[x + 2.4, z - 0.2], [x + 4.0, z - 0.2], [x + 2.4, z + 1.2], [x + 4.0, z + 1.2]].forEach(([bx, bz]) => scenery(G.box(0.14, 1.2, 0.14), dark, { x: bx, y: 0.6, z: bz }));
    scenery(G.box(0.5, 0.6, 0.5), rust, { x: x + 3.2, y: 2.8, z: z + 0.5 }); // motor
    { const belt = scenery(G.box(5.2, 0.12, 0.7), M.rubber(), { x: x, y: 1.9, z: z + 0.5, rz: 0.42 }); scenery(G.box(5.2, 0.3, 0.1), dark, { x: x, y: 1.9, z: z + 0.9, rz: 0.42, cast: false }); scenery(G.box(5.2, 0.3, 0.1), dark, { x: x, y: 1.9, z: z + 0.1, rz: 0.42, cast: false }); }
    // leach tanks and a dryer, pipes between them
    [[x - 3.4, z + 3.4], [x - 0.4, z + 3.4], [x + 2.6, z + 3.4]].forEach(([tx, tz], i) => { scenery(G.cyl(1.3, 2.6, 28), i === 2 ? yellow : M.steelPaint(0x8d969e), { x: tx, y: 1.3, z: tz }); addCyl(tx, tz, 1.34, 0, 2.8); scenery(G.cyl(0.12, 2.8, 10), galv, { x: tx + 1.5, y: 2.9, z: tz, rz: Math.PI / 2, cast: false }); scenery(G.cyl(0.2, 0.6, 12), galv, { x: tx, y: 2.9, z: tz, cast: false }); });
    scenery(G.box(3.4, 2.2, 2.0), M.steelPaint(0x5b6673), { x: x - 5.5, y: 1.1, z: z - 0.5 }); addBox(x - 7.2, x - 3.8, 0, 2.3, z - 1.5, z + 0.5);
    scenery(G.cyl(0.18, 3.0, 10), galv, { x: x - 5.5, y: 3.6, z: z - 0.5 }); // dryer stack
    lampBox(x - 2, 3.6, z - 2.5, 1.6); scenery(G.cyl(0.05, 3.7, 8), galv, { x: x - 2, y: 1.85, z: z - 2.5, cast: false });
    // the yellowcake pallet: drums appear as the stock grows
    scenery(G.box(2.4, 0.14, 1.6), plank, { x: x - 6.5, y: 0.09, z: z + 3.6, cast: false }); addBox(x - 7.7, x - 5.3, 0, 0.16, z + 2.8, z + 4.4);
    for (let i = 0; i < 6; i++) { const d = scenery(G.cyl(0.3, 0.9, 16), cake, { x: x - 7.2 + (i % 3) * 0.7, y: 0.61, z: z + 3.25 + Math.floor(i / 3) * 0.7 }); scenery(G.cyl(0.3, 0.06, 16), dark, { parent: d, y: 0.46, cast: false }); d.visible = false; S.drums.push(d); }
    sign(x + 10.5, z - 4.2, rad(90), 'ORE MILL', ['Crush, leach, dry. Three carts of ore make one drum.', 'Yellowcake is U3O8. It is a fine yellow powder.'], { w: 4.2 });
  })();

  // ================================================================ 3. the enrichment hall and the fuel bench
  const ENR = { x0: -32, x1: 8, z0: -223, z1: -207, h: 7 };
  if (!SKIP.has('enr')) (function buildEnrichment() {
    const { x0, x1, z0, z1, h } = ENR, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const slab = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 + 16, z1 - z0 + 16), new THREE.MeshPhysicalMaterial(withSet(TX.concrete, 20, 12, { color: 0x7d7a74, roughness: 1, normalScale: 0.7 }))); slab.rotation.x = -Math.PI / 2; slab.position.set(cx, 0.015, cz); slab.receiveShadow = true; slab.layers.enable(1); wetMats.push(slab.material); scene.add(slab);
    HARD.push([x0 - 8, x1 + 8, z0 - 8, z1 + 8]); INDOORS.push([x0, x1, z0, z1]);
    const door = { wall: 's', a0: -22.6, a1: -21.4, y1: 2.4 };
    room(x0, x1, z0, z1, 0, h, panel, new THREE.MeshPhysicalMaterial({ color: 0x3a3d42, roughness: 0.35, metalness: 0.1 }), dark, [door], 0.3);
    makeDoor(scene, { kind: 'swing', hinge: [door.a0, 0, z1 + 0.15], axis: 'x', sign: 1, width: 1.2, height: 2.3, swingSign: -1, mesh: doorLeaf(1.2, 2.3, M.steelPaint(0x6a7480)), label: 'Enrichment hall' }).lock = 'badge';
    scenery(G.box(0.5, 0.12, 0.25), lit, { x: -22, y: 2.62, z: z1 + 0.35, cast: false }); halo(-22, 2.52, z1 + 0.35, 0.95);
    scenery(G.box(x1 - x0 + 0.8, 0.6, z1 - z0 + 0.8), dark, { x: cx, y: h + 0.3, z: cz, cast: false });
    [[x0 + 6, z0 - 0.4], [cx, z0 - 0.4], [x1 - 6, z0 - 0.4]].forEach(([x, z]) => scenery(G.box(0.4, 0.25, 0.25), new THREE.MeshBasicMaterial({ color: 0xffe2b0 }), { x, y: 6.2, z, cast: false }));
    // fence with a gate opening in front of the door
    const F = { x0: x0 - 7, x1: x1 + 7, z0: z0 - 7, z1: z1 + 7 };
    const run = (ax, az, bx, bz) => { const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 3)), ry = Math.atan2(-(bz - az), bx - ax), ms = [];
      for (let i = 0; i <= n; i++) ms.push(new THREE.Matrix4().makeTranslation(ax + (bx - ax) * i / n, 1.2, az + (bz - az) * i / n));
      const im = new THREE.InstancedMesh(G.cyl(0.035, 2.4, 8), M.steelPaint(0x9aa3ab), ms.length); ms.forEach((mm, i) => im.setMatrixAt(i, mm)); scene.add(im);
      scenery(G.box(len, 0.05, 0.05), M.steelPaint(0x9aa3ab), { x: (ax + bx) / 2, y: 2.35, z: (az + bz) / 2, ry, cast: false });
      if (DETAIL === 2) scenery(new THREE.PlaneGeometry(len, 2.2), Object.assign(new THREE.MeshStandardMaterial({ map: tiled(texChainlink, len / 1.2, 2), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.6, metalness: 0.5 }), { userData: { keepDouble: true } }), { x: (ax + bx) / 2, y: 1.25, z: (az + bz) / 2, ry, cast: false });
      addBox(Math.min(ax, bx) - 0.04, Math.max(ax, bx) + 0.04, 0, 2.4, Math.min(az, bz) - 0.04, Math.max(az, bz) + 0.04); };
    run(F.x0, F.z0, F.x1, F.z0); run(F.x0, F.z0, F.x0, F.z1); run(F.x1, F.z0, F.x1, F.z1); run(F.x0, F.z1, -24.5, F.z1); run(-19.5, F.z1, F.x1, F.z1);
    sign(-27.5, F.z1 + 1.6, 0, 'RESTRICTED AREA', ['HALEU pilot cascade. Badge holders only.', 'Enrichment stops at 19.75 % U-235.'], { w: 4.6 });
    // inside: three rows of centrifuges on a header, floor markings, lights
    const cf = [], CF = { rows: [-220, -216, -212], n: 12, x0: -28, dx: 2.6 };
    CF.rows.forEach((z) => { for (let i = 0; i < CF.n; i++) cf.push(new THREE.Matrix4().makeTranslation(CF.x0 + i * CF.dx, 1.6, z)); addBox(CF.x0 - 0.4, CF.x0 + (CF.n - 1) * CF.dx + 0.4, 0, 3.4, z - 0.4, z + 0.4);
      scenery(G.cyl(0.08, (CF.n - 1) * CF.dx + 1, 10), galv, { x: CF.x0 + (CF.n - 1) * CF.dx / 2, y: 3.5, z, rz: Math.PI / 2, cast: false });
      for (let i = 0; i < CF.n; i++) scenery(G.cyl(0.03, 0.4, 8), galv, { x: CF.x0 + i * CF.dx, y: 3.4, z, cast: false }); });
    { const im = new THREE.InstancedMesh(G.cyl(0.26, 3.2, 20), white, cf.length); cf.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = DETAIL === 2; im.receiveShadow = true; im.layers.enable(1); scene.add(im); occluders.push(im); S.cascade = im;
      const im2 = new THREE.InstancedMesh(G.cyl(0.34, 0.12, 20), dark, cf.length); cf.forEach((m, i) => im2.setMatrixAt(i, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, -1.6, 0)))); scene.add(im2); }
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) scenery(G.box(3.0, 0.06, 0.18), new THREE.MeshBasicMaterial({ color: 0xfff1d6 }), { x: x0 + 4 + i * 6.4, y: h - 0.5, z: z0 + 4 + j * 8, cast: false });
    if (DETAIL === 2) light(-12, 4.5, -215, 0xfff1dc, 30, 22);
    // the feed station at the east end: a UF6 cylinder in a cradle, a cabinet, the gauge face
    { const fx = 3, fz = -217;
      scenery(G.box(1.6, 1.1, 0.8), M.steelPaint(0x4f5a66), { x: fx, y: 0.55, z: fz }); addBox(fx - 0.8, fx + 0.8, 0, 1.2, fz - 0.4, fz + 0.4);
      const cyl = scenery(G.cyl(0.3, 1.5, 18), white, { x: fx, y: 1.4, z: fz, rz: Math.PI / 2 }); cyl.userData.use = 'feed'; cyl.userData.useDist = 3.8;
      const cab = scenery(G.box(1.2, 2.2, 0.7), M.steelPaint(0x30363c), { x: fx, y: 1.1, z: fz - 2.2 }); cab.userData.use = 'feed'; cab.userData.useDist = 3.8; addBox(fx - 0.6, fx + 0.6, 0, 2.2, fz - 2.55, fz - 1.85);
      scenery(G.cyl(0.05, 2.0, 8), galv, { x: fx, y: 1.0, z: fz - 1.1, rx: Math.PI / 2, cast: false });
      S.feedGauge = gaugeFace(fx, 1.5, fz - 1.84, 0, 1.0, 0.56);
      S.canister = scenery(G.cyl(0.22, 0.9, 16), yellow, { x: fx - 1.6, y: 0.7, z: fz - 2.1 }); scenery(G.box(0.9, 0.1, 0.9), dark, { x: fx - 1.6, y: 0.2, z: fz - 2.1, cast: false }); S.canister.visible = false;
    }
    // the fuel fabrication bench at the west end: a glovebox with an assembly inside
    { const bx = -30.3, bz = -210;
      const bench = scenery(G.box(3.0, 0.1, 1.0), M.steelPaint(0xd9d9d9), { x: bx, y: 0.95, z: bz }); scenery(G.box(2.8, 0.9, 0.9), M.steelPaint(0x3b434c), { x: bx, y: 0.45, z: bz }); addBox(bx - 1.5, bx + 1.5, 0, 1.0, bz - 0.5, bz + 0.5);
      const box = scenery(G.box(2.4, 1.1, 0.9), glass, { x: bx, y: 1.55, z: bz, cast: false }); box.userData.use = 'fab'; box.userData.useDist = 3.6; occluders.push(box);
      scenery(G.box(2.5, 0.08, 1.0), dark, { x: bx, y: 2.12, z: bz, cast: false }); [-0.7, 0.3].forEach((dx) => scenery(G.cyl(0.14, 0.5, 14), M.rubber(), { x: bx + dx, y: 1.35, z: bz + 0.5, rx: Math.PI / 2 }));
      bench.userData.use = 'fab'; bench.userData.useDist = 3.6;
      const asm = new THREE.Group(); asm.position.set(bx + 0.5, 1.0, bz); scene.add(asm);
      scenery(new THREE.CylinderGeometry(0.16, 0.16, 0.95, 6), M.steelPaint(0x8d969e), { parent: asm, y: 0.5 }); for (let i = 0; i < 7; i++) { const a = i * Math.PI * 2 / 7; scenery(G.cyl(0.02, 0.9, 6), M.fuel(), { parent: asm, x: Math.cos(a) * 0.09, y: 0.5, z: Math.sin(a) * 0.09, cast: false }); }
      S.assembly = asm; asm.visible = false;
      S.fabGauge = gaugeFace(x0 + 0.16, 1.6, bz - 1.6, Math.PI / 2, 0.9, 0.5);
      plaque(x0 + 0.16, 1.8, -214, Math.PI / 2, 'From ore to fuel', ['Mine the ore. Mill it to yellowcake.', 'Convert it to UF6 gas. Spin it in the', 'cascade to 19.75 % U-235. Press the', 'oxide into pellets. Stack the pellets', 'into pins. Bundle the pins. Load the', 'core. That is the whole chain.'], 2.0);
    }
  })();
  function gaugeFace(x, y, z, ry, w, h) {
    const c = document.createElement('canvas'); c.width = 384; c.height = 216; const g = c.getContext('2d'); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    scenery(G.box(w + 0.08, h + 0.08, 0.06), M.steelPaint(0x30363c), { x, y, z, ry, cast: false });
    scenery(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.6, roughness: 0.5 }), { x: x + Math.sin(ry) * 0.035, y, z: z + Math.cos(ry) * 0.035, ry, cast: false });
    const face = { c, g, tex, last: '' };
    face.draw = (title, value, unit, sub, frac, alert) => { const key = title + value + unit + sub + frac + alert; if (key === face.last) return; face.last = key;
      g.fillStyle = '#0d0a05'; g.fillRect(0, 0, 384, 216); g.fillStyle = '#78797f'; g.font = '500 22px Inter, system-ui, sans-serif'; g.textBaseline = 'top'; g.fillText(title.toUpperCase(), 20, 18);
      g.fillStyle = alert ? '#ffb547' : '#4fe0a8'; g.beginPath(); g.arc(352, 30, 7, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fffcf4'; g.font = '500 64px Inter, system-ui, sans-serif'; g.fillText(value, 20, 62); const vw = g.measureText(value).width; g.fillStyle = '#78797f'; g.font = '500 24px Inter, system-ui, sans-serif'; g.fillText(unit, 26 + vw, 96); g.fillText(sub, 20, 156);
      if (frac !== undefined) { g.fillStyle = 'rgba(255,252,244,0.18)'; g.fillRect(20, 196, 344, 6); g.fillStyle = '#fffcf4'; g.fillRect(20, 196, 344 * Math.max(0, Math.min(1, frac)), 6); }
      tex.needsUpdate = true; };
    return face;
  }

  // ================================================================ 4. the fuel transfer port on the silo top
  if (!SKIP.has('port')) (function buildPort() {
    const px = 2.0, pz = 1.9, y = MOD_Y + 0.3; // on the shield plug deck, clear of the head and the crane
    const ring = scenery(G.cyl(0.62, 0.16, 32), yellow, { x: px, y: y + 0.08, z: pz }); ring.userData.use = 'fuelport'; ring.userData.useDist = 3.0;
    const lid = scenery(G.cyl(0.5, 0.1, 32), M.steelPaint(0x5b6673), { x: px, y: y + 0.21, z: pz }); lid.userData.use = 'fuelport'; lid.userData.useDist = 3.0; S.portLid = lid;
    [0, 1, 2, 3].forEach((i) => { const a = i * Math.PI / 2; scenery(G.box(0.1, 0.06, 0.2), dark, { x: px + Math.cos(a) * 0.5, y: y + 0.29, z: pz + Math.sin(a) * 0.5, ry: -a, cast: false }); });
    addCyl(px, pz, 0.64, y, y + 0.27);
    const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#e3b32a'; g.fillRect(0, 0, 512, 160); g.fillStyle = '#1a1612'; g.font = '700 48px Inter, system-ui, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText('FUEL TRANSFER PORT', 256, 58); g.font = '500 30px Inter, system-ui, sans-serif'; g.fillText('Fresh assemblies only', 256, 114);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    scenery(new THREE.PlaneGeometry(0.9, 0.28), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), { x: px, y: y + 0.03, z: pz + 0.95, rx: -Math.PI / 2, cast: false });
  })();

  // ================================================================ 5. the bunker: an old pool reactor and the vault
  const BZ = 24;
  const BK = { cx: -226, cz: BZ, R: 24, H: 8.5, hall: { x0: -228, x1: -212, z0: BZ - 5.5, z1: BZ + 5.5, h: 3.6 }, cor: { x0: -212, x1: -205, z0: BZ - 1.5, z1: BZ + 1.5, h: 3.0 }, vault: { x0: -222, x1: -216, z0: BZ + 5.5, z1: BZ + 10.5, h: 3.0 } };
  if (!SKIP.has('bunker')) (function buildBunker() {
    const { cx, cz, R, H: Hm, hall, cor, vault } = BK;
    const grass = mat(withSet(TX.grass, 1, 1, { color: 0x7e8a6a, metalness: 0, roughness: 1.0, normalScale: 0.8 }));
    mound(cx, cz, R, Hm, grass, 0, 0.1, 2.9, 10.4);
    // corridor and portal
    room(cor.x0, cor.x1, cor.z0, cor.z1, 0, cor.h, concreteOld, concreteOld, concreteOld, [{ wall: 'w', a0: cor.z0, a1: cor.z1, y1: cor.h }, { wall: 'e', a0: cor.z0 + 0.1, a1: cor.z1 - 0.1, y1: 2.6 }], 0.6);
    { const px = cor.x1 + 0.3; // portal face: two cheeks and a lintel around the door
      scenery(G.box(1.2, 4.2, 1.0), concreteOld, { x: px, y: 2.1, z: cor.z0 - 0.6 }); scenery(G.box(1.2, 4.2, 1.0), concreteOld, { x: px, y: 2.1, z: cor.z1 + 0.6 }); scenery(G.box(1.2, 1.6, 5.2), concreteOld, { x: px, y: 3.4, z: cz });
      addBox(px - 0.6, px + 0.6, 0, 4.2, cor.z0 - 1.1, cor.z0 - 0.1); addBox(px - 0.6, px + 0.6, 0, 4.2, cor.z1 + 0.1, cor.z1 + 1.1); addBox(px - 0.6, px + 0.6, 2.6, 4.2, cor.z0 - 0.1, cor.z1 + 0.1); }
    { const leaf = doorLeaf(2.6, 2.5, M.steelPaint(0x5a6168), { window: false, bar: false, thick: 0.3 }); const d = makeDoor(scene, { kind: 'swing', hinge: [cor.x1 + 0.35, 0.1, cz - 1.3], axis: 'z', sign: 1, width: 2.6, height: 2.5, thick: 0.3, swingSign: 1, mesh: leaf, label: 'Blast door' }); d.heavy = true; }
    sign(cor.x1 + 3.5, cz - 4.8, rad(90), 'ATX-1', ['Pool reactor. 100 kW thermal.', 'First critical 1962. Shut down 1979.'], { w: 3.2 });
    scenery(G.box(0.5, 0.12, 0.25), lit, { x: cor.x1 + 0.95, y: 2.9, z: cz, cast: false }); halo(cor.x1 + 0.95, 2.8, cz, 0.95);
    // the hall
    room(hall.x0, hall.x1, hall.z0, hall.z1, 0, hall.h, concreteOld, concreteOld, concreteOld, [{ wall: 'e', a0: cor.z0, a1: cor.z1, y1: cor.h }, { wall: 's', a0: -220.1, a1: -217.9, y1: 2.3 }], 0.6);
    HARD.push([hall.x0, cor.x1 + 1, hall.z0, vault.z1]); INDOORS.push([hall.x0, cor.x1, hall.z0, vault.z1]);
    for (let x = -226; x <= -214; x += 4) lampBox(x, hall.h - 0.15, cz, 1.3, 0xd9e4ff);
    if (DETAIL === 2) light(-216, 3.0, cz, 0xd9e4ff, 6, 14);
    // the pool: a concrete tank at the west end, blue water, the core under it, a catwalk over it
    const P = { x0: -227.3, x1: -220, z0: cz - 3.8, z1: cz + 3.8, top: 1.4 };
    [[P.x0 - 0.3, P.x1 + 0.3, P.z0 - 0.3, P.z0], [P.x0 - 0.3, P.x1 + 0.3, P.z1, P.z1 + 0.3], [P.x0 - 0.3, P.x0, P.z0, P.z1], [P.x1, P.x1 + 0.3, P.z0, P.z1]].forEach(([a, b, c, d]) => { scenery(G.box(b - a, P.top - 0.1, d - c), concrete, { x: (a + b) / 2, y: (P.top + 0.1) / 2, z: (c + d) / 2 }); addBox(a, b, 0, P.top, c, d); });
    addBox(P.x0, P.x1, 0, 1.0, P.z0, P.z1); // a hidden floor under the water, in case you fall in
    scenery(G.box(P.x1 - P.x0, 0.05, P.z1 - P.z0), rockDark, { x: (P.x0 + P.x1) / 2, y: 0.15, z: (P.z0 + P.z1) / 2, cast: false });
    const water = new THREE.Mesh(new THREE.PlaneGeometry(P.x1 - P.x0, P.z1 - P.z0), cherenkov); water.rotation.x = -Math.PI / 2; water.position.set((P.x0 + P.x1) / 2, P.top - 0.2, (P.z0 + P.z1) / 2); if (!SKIP.has('water')) { scene.add(water); S.pool = water; }
    { const cxp = -223.6, czp = cz + 0.9; scenery(G.box(1.5, 0.1, 1.5), dark, { x: cxp, y: 0.3, z: czp, cast: false });
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { if ((i + j) % 2) continue; scenery(G.box(0.14, 0.7, 0.14), coreGlow, { x: cxp - 0.56 + i * 0.28, y: 0.7, z: czp - 0.56 + j * 0.28, cast: false }); }
      scenery(G.box(1.1, 0.05, 1.1), M.steelPaint(0x8d969e), { x: cxp, y: 1.06, z: czp, cast: false });
      light(cxp, 2.4, czp, 0x4fd0ff, DETAIL === 2 ? 14 : 9, 18); }
    // catwalk across the pool at 1.5 m, with handrails, and five steps up to it from the hall floor
    { const cw = { x0: P.x0 + 0.1, x1: -219.7, z0: cz - 2.6, z1: cz - 1.4, y: 1.5 };
      scenery(G.box(cw.x1 - cw.x0, 0.08, cw.z1 - cw.z0), M.steelPaint(0x8a949e), { x: (cw.x0 + cw.x1) / 2, y: cw.y - 0.04, z: (cw.z0 + cw.z1) / 2 }); addSurf(cw.x0, cw.x1, cw.z0, cw.z1, cw.y);
      [cw.z0, cw.z1].forEach((z) => { scenery(G.cyl(0.02, cw.x1 - cw.x0, 8), galv, { x: (cw.x0 + cw.x1) / 2, y: cw.y + 1.0, z, rz: Math.PI / 2, cast: false }); scenery(G.cyl(0.016, cw.x1 - cw.x0, 8), galv, { x: (cw.x0 + cw.x1) / 2, y: cw.y + 0.5, z, rz: Math.PI / 2, cast: false }); for (let x = cw.x0; x <= cw.x1; x += 1.5) scenery(G.cyl(0.018, 1.05, 8), galv, { x, y: cw.y + 0.52, z, cast: false }); addBox(cw.x0 - 0.05, cw.x1 + 0.05, cw.y, cw.y + 1.1, z - 0.04, z + 0.04, { noFloor: true }); });
      scenery(G.cyl(0.02, cw.z1 - cw.z0, 8), galv, { x: cw.x0, y: cw.y + 1.0, z: (cw.z0 + cw.z1) / 2, rx: Math.PI / 2, cast: false }); addBox(cw.x0 - 0.05, cw.x0 + 0.05, cw.y, cw.y + 1.1, cw.z0, cw.z1, { noFloor: true });
      for (let k = 0; k < 5; k++) { const top = 0.1 + 0.28 * (k + 1), sx0 = cw.x1 + 0.3 * (4 - k); scenery(G.box(0.3, top - 0.1, cw.z1 - cw.z0), concrete, { x: sx0 + 0.15, y: top / 2 + 0.05, z: (cw.z0 + cw.z1) / 2 }); addBox(sx0, sx0 + 0.3, 0, top, cw.z0, cw.z1); } }
    // old control desk, dials, plaques
    { const dx = -214.5, dz = cz + 3.5; scenery(G.box(2.6, 0.9, 0.8), M.steelPaint(0x7f8a6a), { x: dx, y: 0.55, z: dz }); addBox(dx - 1.3, dx + 1.3, 0, 1.2, dz - 0.4, dz + 0.4);
      const sl = scenery(G.box(2.6, 0.5, 0.7), M.steelPaint(0x6c765a), { x: dx, y: 1.15, z: dz - 0.05, rx: -0.5 });
      const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#5a634a'; g.fillRect(0, 0, 1024, 256);
      ['PERIOD', 'LOG N', 'FLUX', 'POOL T', 'ROD 1', 'ROD 2'].forEach((lab, i) => { const x = 90 + i * 150; g.fillStyle = '#e8e4d2'; g.beginPath(); g.arc(x, 110, 52, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#1a1612'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, 110); g.lineTo(x + Math.cos(2.2 + i * 0.7) * 40, 110 + Math.sin(2.2 + i * 0.7) * 40); g.stroke(); g.fillStyle = '#e8e4d2'; g.font = '600 22px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(lab, x, 200); });
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scenery(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), { parent: sl, y: 0.26, z: 0.0, rx: -Math.PI / 2, cast: false });
      const lamp = scenery(G.box(0.3, 0.1, 0.1), new THREE.MeshBasicMaterial({ color: 0xff3a2a }), { x: dx - 0.9, y: 1.52, z: dz - 0.3, cast: false }); S.oldLamp = lamp;
      plaque(dx - 0.3, 1.8, hall.z1 - 0.15, Math.PI, 'Why the water glows blue', ['Fission throws out fast electrons.', 'In water they move faster than light', 'does in water. The water gives off', 'blue light as they slow. This is', 'Cherenkov light. Three metres of', 'water also stop the radiation.'], 2.0);
      plaque(hall.x1 - 0.16, 1.8, cz - 3.5, -Math.PI / 2, 'ATX-1 pool reactor', ['A small research reactor. 100 kW.', 'Plate fuel in an open tank of water.', 'The water cools it and shields it.', 'Operators stood at this desk and', 'watched the glow. Shut down 1979.', 'The fuel went back to the state.'], 2.0);
    }
    // the vault: a steel door in the north wall, a keypad beside it, the display case inside
    room(vault.x0, vault.x1, vault.z0, vault.z1, 0, vault.h, concreteOld, concreteOld, concreteOld, [{ wall: 'n', a0: -220.1, a1: -217.9, y1: 2.3 }], 0.6);
    { const leaf = doorLeaf(2.2, 2.3, M.steelPaint(0x8a8f96), { window: false, bar: false, thick: 0.25 }); scenery(G.cyl(0.32, 0.08, 24), dark, { parent: leaf, z: -0.17, rx: Math.PI / 2, cast: false }); [0, 1, 2].forEach((i) => scenery(G.box(0.08, 0.5, 0.08), dark, { parent: leaf, z: -0.2, rz: i * 1.047, cast: false }));
      const d = makeDoor(scene, { kind: 'swing', hinge: [-220.1, 0.1, vault.z0 + 0.3], axis: 'x', sign: 1, width: 2.2, height: 2.3, thick: 0.25, swingSign: 1, mesh: leaf, label: 'Vault door' }); d.lock = 'vault';
      scenery(G.box(0.22, 0.3, 0.06), dark, { x: -217.2, y: 1.4, z: vault.z0 - 0.03, cast: false }); scenery(G.box(0.16, 0.2, 0.02), litMat(0x9fe6ff, 1.2), { x: -217.2, y: 1.42, z: vault.z0 - 0.07, cast: false });
      lampBox(-219, vault.h - 0.15, cz + 8, 1.2, 0xffd9a4);
      // display case with the ingot, the sample vial on a wall bracket, shelves with ledgers and a film reel
      scenery(G.box(1.2, 0.9, 0.8), M.steelPaint(0x30363c), { x: -219, y: 0.55, z: cz + 9.2 }); addBox(-219.6, -218.4, 0, 1.0, cz + 8.8, cz + 9.6);
      const cs = scenery(G.box(1.1, 0.7, 0.7), glass, { x: -219, y: 1.35, z: cz + 9.2, cast: false }); occluders.push(cs);
      const ingot = scenery(G.box(0.5, 0.16, 0.22), ingotMat, { x: -219.1, y: 1.1, z: cz + 9.2 }); S.ingot = ingot;
      [ingot, cs].forEach((m) => { m.userData.use = 'read'; m.userData.text = '<b>Uranium metal, element 92</b> · One ingot. 92 protons in every nucleus. Natural uranium is 0.7 % U-235. The rest is U-238. This piece weighs 3.4 kg.'; });
      scenery(G.box(0.28, 0.04, 0.22), M.steelPaint(0x8d969e), { x: vault.x1 - 0.14, y: 1.25, z: cz + 8, cast: false });
      const vial = scenery(G.cyl(0.03, 0.14, 10), litMat(0xb8ff2a, 1.4), { x: vault.x1 - 0.16, y: 1.34, z: cz + 8 }); vial.userData.item = 'vial'; S.vial = vial; S.vialBox = hitbox(vault.x1 - 0.2, 1.34, cz + 8, 0.36, 0.36, 0.36, { item: 'vial' });
      scenery(G.box(0.3, 0.04, 3.4), plank, { x: vault.x0 + 0.4, y: 1.6, z: cz + 8.2 }); for (let i = 0; i < 7; i++) scenery(G.box(0.22, 0.3, 0.06), M.steelPaint([0x5a3b2a, 0x2a3b5a, 0x3b5a2a][i % 3]), { x: vault.x0 + 0.4, y: 1.77, z: cz + 6.8 + i * 0.4 });
      scenery(G.cyl(0.26, 0.04, 20), dark, { x: vault.x0 + 0.5, y: 2.1, z: cz + 9.6, rz: Math.PI / 2, cast: false });
      plaque(vault.x1 - 0.16, 1.7, cz + 9.4, -Math.PI / 2, 'Vault log', ['1962. Two sample ingots received.', '1979. One ingot returned to the state.', '1980. Vault sealed. Code: the element.'], 1.4);
    }
  })();

  // ================================================================ 6. server halls inside the data hall
  (function buildServerHalls() {
    if (!dc || SKIP.has('dc')) return;
    const { HX0, HX1, HZ0, HZ1, HH, walls, aisles } = dc;
    const wallMat = M.panel(0xc3c8cd, 6, 3), sillMat = M.steelPaint(0x30363c);
    const names = ['SERVER HALL 1', 'SERVER HALL 2', 'SERVER HALL 3'];
    const bounds = [HX0, ...walls, HX1 - 6.5];
    walls.forEach((wx, wi) => {
      let z = HZ0 + 0.15;
      const ops = aisles.map(([a0, a1]) => ({ a0, a1 })).sort((p, q) => p.a0 - q.a0);
      for (const o of ops) { if (o.a0 - z > 0.05) { scenery(G.box(0.2, HH - 0.2, o.a0 - z), wallMat, { x: wx, y: HH / 2, z: (z + o.a0) / 2 }); addBox(wx - 0.1, wx + 0.1, 0, HH, z, o.a0); }
        scenery(G.box(0.2, HH - 2.6, o.a1 - o.a0), wallMat, { x: wx, y: 2.4 + (HH - 2.6) / 2, z: (o.a0 + o.a1) / 2 }); addBox(wx - 0.1, wx + 0.1, 2.4, HH, o.a0, o.a1);
        scenery(G.box(0.26, 0.1, o.a1 - o.a0 + 0.1), sillMat, { x: wx, y: 2.4, z: (o.a0 + o.a1) / 2, cast: false });
        const leaf = doorLeaf(o.a1 - o.a0 - 0.1, 2.3, M.glass(), { window: false, bar: false, thick: 0.05 });
        makeDoor(scene, { kind: 'slide', hinge: [wx, 0, o.a0 + 0.05], axis: 'z', sign: 1, width: o.a1 - o.a0 - 0.1, height: 2.3, thick: 0.06, mesh: leaf, label: 'Containment door' });
        z = o.a1; }
      if (HZ1 - 0.15 - z > 0.05) { scenery(G.box(0.2, HH - 0.2, HZ1 - 0.15 - z), wallMat, { x: wx, y: HH / 2, z: (z + HZ1 - 0.15) / 2 }); addBox(wx - 0.1, wx + 0.1, 0, HH, z, HZ1 - 0.15); }
    });
    // a name board high on each hall's west wall, and a floor number at the north aisle
    bounds.slice(0, 3).forEach((bx0, i) => {
      const bx1 = bounds[i + 1], c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d');
      g.fillStyle = '#0d0a05'; g.fillRect(0, 0, 1024, 256); g.fillStyle = '#fffcf4'; g.font = '700 110px Inter, Aspekta, system-ui, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText(names[i], 512, 100);
      g.fillStyle = '#9a9b9f'; g.font = '500 44px Inter, system-ui, sans-serif'; g.fillText(['2.7 MW IT load · 4 cold aisles', '2.6 MW IT load · 4 cold aisles', '2.7 MW IT load · 4 cold aisles'][i], 512, 200);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      scenery(new THREE.PlaneGeometry(5.2, 1.3), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.25 }), { x: bx0 + 0.11 + (i === 0 ? 0.2 : 0), y: HH - 2.2, z: (HZ0 + HZ1) / 2, ry: Math.PI / 2, cast: false });
    });
  })();

  // ================================================================ runtime
  const OBJ = [
    { id: 'mine', name: 'Find the uranium mine', secret: true, test: (p) => Math.hypot(p.x - MINE.x0, p.z - MINE.tz) < 14 },
    { id: 'pick', name: 'Mine uranium ore with the pickaxe', secret: true },
    { id: 'mill', name: 'Turn three ore into yellowcake at the mill', secret: true },
    { id: 'enrich', name: 'Run the enrichment cascade', secret: true },
    { id: 'fab', name: 'Build a fuel assembly', secret: true },
    { id: 'fuelchain', name: 'Load fresh fuel through the silo port', secret: true },
    { id: 'bunker', name: 'Find the old pool reactor in the bunker', secret: true, test: (p) => p.x > BK.hall.x0 && p.x < BK.hall.x1 && p.z > BK.hall.z0 && p.z < BK.hall.z1 },
    { id: 'vault', name: 'Open the vault and take the sample', secret: true },
  ];
  const VAULT_KEYPAD = { code: '92', title: 'Vault · keypad', hint: 'Two digits. Count the protons in the element the vault holds.', wrong: 'Not that one. The claim sign and the vault log both say it.', key: 'vault', objective: null, ok: 'the vault is open' };

  function refreshStock() {
    const st = S.stock;
    S.drums.forEach((d, i) => { d.visible = i < st.cake; });
    if (S.canister) S.canister.visible = st.haleu > 0;
    if (S.assembly) S.assembly.visible = st.fuel > 0;
    if (S.pick) S.pick.visible = S.pickBox.visible = !H.walk?.has('pickaxe');
    if (S.vial) S.vial.visible = S.vialBox.visible = !H.walk?.has('vial');
    if (S.hand) S.hand.visible = !!H.walk?.has('pickaxe');
    const parts = []; if (st.ore) parts.push(`${st.ore} ore`); if (st.cake) parts.push(`${st.cake} yellowcake`); if (st.haleu) parts.push(`${st.haleu} HALEU`); if (st.fuel) parts.push(`${st.fuel} fuel assembl${st.fuel > 1 ? 'ies' : 'y'}`);
    if (H.stockEl) { H.stockEl.textContent = parts.join(' · '); H.stockEl.classList.toggle('hidden', !parts.length); }
    H.save?.('stock', { ...st });
  }
  function label(t) {
    const st = S.stock, has = (k) => H.walk?.has(k);
    switch (t.use) {
      case 'ore': { const n = t.object.userData.node; return n.hits <= 0 ? ['Worked-out face', 'Nothing left'] : has('pickaxe') ? ['Uranium ore', `Mine · ${n.hits} swing${n.hits > 1 ? 's' : ''} left`] : ['Uranium ore', 'Needs a pickaxe. Look in the tool shed.']; }
      case 'mill': return ['Ore mill', st.ore >= 3 ? 'Load 3 ore' : `Needs 3 ore · you have ${st.ore}`];
      case 'feed': return ['Cascade feed', S.run ? `Running · ${Math.round(S.run.t / S.run.dur * 100)} %` : st.cake > 0 ? 'Feed one drum of yellowcake' : 'Needs yellowcake from the mill'];
      case 'fab': return ['Fuel fabrication', st.haleu > 0 ? 'Build an assembly' : 'Needs a HALEU canister'];
      case 'fuelport': return ['Fuel transfer port', st.fuel > 0 ? 'Load the assembly' : 'Needs a fresh fuel assembly'];
      case 'read': return ['Plaque', 'Read'];
      default: return [t.use, 'Use'];
    }
  }
  function interact(t) {
    const st = S.stock, { walk, toast, audio, objectives } = H;
    if (t.item === 'pickaxe') { walk.grant('pickaxe'); H.saveInv?.(); refreshStock(); toast('<b>Pickaxe</b> · the ore is in the adit', true); audio.click(); return true; }
    if (t.item === 'vial') { walk.grant('vial'); H.saveInv?.(); refreshStock(); toast('<b>Sample vial</b> · natural uranium, 0.7 % U-235', true); audio.click(); objectives.complete('vault'); return true; }
    if (!t.use) return false;
    if (t.use === 'read') { toast(t.object.userData.text); audio.click(); return true; }
    if (t.use === 'ore') {
      const n = t.object.userData.node;
      if (n.hits <= 0) { toast('This face is worked out.'); return true; }
      if (!walk.has('pickaxe')) { toast('You need a pickaxe. There is one in the tool shed by the portal.'); return true; }
      n.hits--; audio.footstep(true); n.flash = 1;
      if (n.hits > 0) { toast(`<b>Chip</b> · ${n.hits} more swing${n.hits > 1 ? 's' : ''}`); n.crystals[n.crystals.length - n.hits - 1].visible = false; return true; }
      n.crystals.forEach((c) => { c.material = oreDead; }); st.ore++; refreshStock(); toast('<b>Uranium ore</b> · one cart load. The mill is down the track.', true); audio.click(); objectives.complete('pick'); return true;
    }
    if (t.use === 'mill') {
      if (st.ore < 3) { toast(`The mill needs three ore. You have ${st.ore}.`); return true; }
      st.ore -= 3; st.cake++; refreshStock(); toast('<b>Yellowcake</b> · crushed, leached and dried. One drum of U3O8 on the pallet.', true); audio.click(); objectives.complete('mill'); return true;
    }
    if (t.use === 'feed') {
      if (S.run) { toast(`The cascade is running. ${Math.round(S.run.t / S.run.dur * 100)} % done.`); return true; }
      if (st.cake < 1) { toast('The feed station needs a drum of yellowcake from the mill.'); return true; }
      st.cake--; refreshStock(); S.run = { t: 0, dur: 24 }; toast('<b>Cascade started</b> · yellowcake to UF6, then stage by stage to 19.75 %. About half a minute.', true); audio.click(); return true;
    }
    if (t.use === 'fab') {
      if (st.haleu < 1) { toast('The bench needs a HALEU canister from the cascade.'); return true; }
      st.haleu--; st.fuel++; refreshStock(); toast('<b>Fuel assembly</b> · pellets pressed, pins loaded, bundle sealed. Take it to the silo top.', true); audio.click(); objectives.complete('fab'); return true;
    }
    if (t.use === 'fuelport') {
      if (st.fuel < 1) { toast('The port takes fresh fuel assemblies. Build one at the enrichment hall first.'); return true; }
      st.fuel--; refreshStock(); S.portFlash = 1; toast('<b>Fresh fuel loaded</b> · from the mine to the core. The whole chain, done by you.', true); audio.click(); objectives.complete('fuelchain'); return true;
    }
    return false;
  }
  function update(dt, t, player) {
    if (S.run) { S.run.t += dt; if (S.run.t >= S.run.dur) { S.run = null; S.stock.haleu++; refreshStock(); H.toast?.('<b>HALEU canister</b> · 19.75 % U-235, sealed. The fuel bench is at the far end of the hall.', true); H.audio?.click(); H.objectives?.complete('enrich'); } }
    if (S.feedGauge && player && Math.hypot(player.x - 3, player.z + 217) < 30) { const f = S.run ? S.run.t / S.run.dur : 0; S.feedGauge.draw('Cascade', S.run ? (0.7 + 19.05 * f).toFixed(2) : S.stock.haleu ? '19.75' : '0.00', '% U-235', S.run ? `Stage ${Math.min(34, 1 + Math.floor(f * 34))} of 34` : S.stock.haleu ? 'Product sealed' : 'Idle · feed a drum', f, !!S.run); }
    if (S.fabGauge && player && Math.hypot(player.x + 30, player.z + 210) < 30) S.fabGauge.draw('Fuel bench', String(S.stock.fuel), 'assemblies', S.stock.haleu ? 'HALEU on hand' : 'Waiting for HALEU', undefined, false);
    for (const n of S.nodes) if (n.flash > 0) { n.flash = Math.max(0, n.flash - dt * 4); n.group.scale.setScalar(1 + n.flash * 0.08); }
    if (S.portFlash > 0 && S.portLid) { S.portFlash = Math.max(0, S.portFlash - dt * 0.6); S.portLid.position.y = MOD_Y + 0.51 + Math.sin(S.portFlash * Math.PI) * 0.35; }
    if (S.pool) { cherenkov.emissiveIntensity = 0.5 + 0.12 * Math.sin(t * 1.7) + 0.05 * Math.sin(t * 5.3); cherenkov.normalMap.offset.set(t * 0.02, t * 0.013); }
    if (S.oldLamp) S.oldLamp.material.color.setHex(Math.floor(t * 0.7) % 2 ? 0xff3a2a : 0x3a0a0a);
    ore.emissiveIntensity = 0.75 + 0.25 * Math.sin(t * 2.1);
    const on = !!player;
    for (const l of S.lights) { const want = on && Math.hypot(player.x - l.position.x, player.z - l.position.z) < l.distance * 2.2 ? l.userData.on : 0; if (l.intensity !== want) l.intensity = want; }
  }
  /** Host hooks: walk, toast, audio, objectives, save(k, v), saveInv(), stockEl, stock (saved stock). */
  function bind(h) {
    Object.assign(H, h);
    if (h.stock) Object.assign(S.stock, h.stock);
    // the pickaxe in the figure's hand once you have it
    if (rig?.foreR) { const g = new THREE.Group(); g.position.set(0, -0.3, 0); g.rotation.set(0.3, 0, 0); rig.foreR.add(g); scenery(G.cyl(0.02, 0.8, 8), timber, { parent: g, y: -0.4, cast: false }); scenery(G.box(0.44, 0.05, 0.05), dark, { parent: g, y: -0.78, cast: false }); S.hand = g; g.visible = false; }
    refreshStock();
  }
  return { objectives: OBJ, vaultKeypad: VAULT_KEYPAD, label, interact, update, bind, refreshStock, state: S, places: { mine: MINE, mill: MILL, enrichment: ENR, bunker: BK } };
}
