// quests.js: things to do with what the hidden places give you. A fuel desk in the industrial park that buys
// uranium for cash. A roadside store at the edge of town that sells energy drinks, to certificate holders only,
// and the nuclear history exam that earns the certificate. A camera and an in-game social app ("Y") that
// scores photos of special sites. Highway traffic that can hit you. A rooftop parachute landing that counts.
// The static pieces merge through the same batching helpers secrets.js uses, so each place costs a few draw calls.
import * as THREE from 'three';
import { PLAYER, buildRig, poseRig } from './walk.js';

const PRICES = { ore: 1000, cake: 22500, haleu: 300000, fuel: 2000000 }; // what the fuel desk pays. The chain from three ore to one assembly is worth about two million.
// Y pays almost nothing. Only an epic shot (a flagged spot) earns anything: a few hundred dollars the first time, pocket change after.
// About one epic photo in three hundred gets bought by a brand for real money. A plain photo earns likes and nothing else.
const EPIC_FRESH = [300, 1500], EPIC_AGAIN = [10, 40], JACKPOT = 1 / 300, JACKPOT_PAY = [500000, 2000000];
const PRICE_NAMES = { ore: 'ore', cake: 'yellowcake', haleu: 'HALEU', fuel: 'fuel assembl' };
const DRINK = 12;
// the exam: five questions drawn from the bank, four of five to pass. The first answer is the right one; they are shuffled on screen.
const BANK = [
  { q: 'The first self-sustaining nuclear chain reaction ran on 2 December 1942. Where?', a: ['Chicago Pile-1, under the stands of Stagg Field', 'The Clinton pile at Oak Ridge', 'A laboratory at Los Alamos', 'The B Reactor at Hanford'] },
  { q: 'Who led the team that built Chicago Pile-1?', a: ['Enrico Fermi', 'J. Robert Oppenheimer', 'Niels Bohr', 'Ernest Lawrence'] },
  { q: 'In December 1951 a reactor made usable electricity for the first time and lit four light bulbs. Which reactor?', a: ['EBR-I, in Idaho', 'Shippingport, in Pennsylvania', 'Calder Hall, in England', 'Obninsk, in the Soviet Union'] },
  { q: 'What coolant did EBR-I use?', a: ['A sodium-potassium alloy, NaK', 'Light water', 'Heavy water', 'Helium gas'] },
  { q: 'The first nuclear power station to feed a public grid started up in 1954. Where?', a: ['Obninsk, Soviet Union', 'Shippingport, United States', 'Calder Hall, United Kingdom', 'Marcoule, France'] },
  { q: 'Which plant, opened in 1957, was the first full-scale civilian nuclear power plant in the United States?', a: ['Shippingport, Pennsylvania', 'Dresden, Illinois', 'Indian Point, New York', 'Yankee Rowe, Massachusetts'] },
  { q: 'Nuclear fission was first identified by chemistry in December 1938. By whom?', a: ['Otto Hahn and Fritz Strassmann', 'Marie and Pierre Curie', 'Ernest Rutherford and Frederick Soddy', 'James Chadwick and John Cockcroft'] },
  { q: 'Who explained the physics of fission, and gave it the name, early in 1939?', a: ['Lise Meitner and Otto Frisch', 'Leo Szilard and Eugene Wigner', 'Hans Bethe and Edward Teller', 'Irène and Frédéric Joliot-Curie'] },
  { q: 'Who identified uranium in 1789 and named it after the planet Uranus?', a: ['Martin Heinrich Klaproth', 'Henri Becquerel', 'Antoine Lavoisier', 'Dmitri Mendeleev'] },
  { q: 'President Eisenhower gave the "Atoms for Peace" speech in 1953. To whom?', a: ['The United Nations General Assembly', 'A joint session of the U.S. Congress', 'The Geneva Conference', 'The National Press Club'] },
  { q: 'The first nuclear-powered submarine, launched in 1954, was the...', a: ['USS Nautilus', 'USS Seawolf', 'USS Skate', 'USS Triton'] },
  { q: 'EBR-II, the sodium-cooled fast reactor in Idaho, ran its landmark passive-safety tests in which year?', a: ['1986', '1964', '1979', '1994'] },
  { q: 'Which element did Glenn Seaborg’s team first produce, in the winter of 1940 to 1941?', a: ['Plutonium', 'Neptunium', 'Americium', 'Curium'] },
  { q: 'The only nuclear reactor the United States has flown in space, launched in 1965, was...', a: ['SNAP-10A', 'SNAP-27', 'Kilopower', 'TOPAZ'] },
  { q: 'Calder Hall, opened in 1956 as the first commercial-scale nuclear station, stands in...', a: ['England', 'Scotland', 'Wales', 'France'] },
];
// photo spots: where to stand, what to look at, and how the feed reacts. likes is the base; the first photo of a spot earns it in full.
const SPOTS = [
  { id: 'silo', name: 'The reactor building', at: [0, 6, 0], r: 60, likes: 2200, cap: 'Ten megawatts. One truck. #microreactor' },
  { id: 'control', name: 'The video wall', at: [40, 2.4, 7.0], r: 10, likes: 4200, cap: 'The wall knows everything. 550 °C, all day.' },
  { id: 'datahall', name: 'The racks', at: [15, 1.4, -56], r: 26, inside: [-4, 44, -66, -44], likes: 3600, cap: 'Eight megawatts of blinking lights.' },
  { id: 'dcroof', name: 'The data hall roof', at: [20, 10, -55], r: 24, minY: 8, likes: 6500, cap: 'Roof access. Fans, not rivers.' },
  { id: 'turbines', name: 'The wind farm', at: [[-150, -140], [-186, -108], [-214, -62], [-232, -8], [-120, -190], [-240, 50]], r: 70, likes: 2600, cap: 'Backup.' },
  { id: 'plane', name: 'Airborne', self: 'plane', epic: true, likes: 16000, cap: 'Office view today.' },
  { id: 'chute', name: 'Under the canopy', self: 'chute', epic: true, likes: 24000, cap: 'Did not stick the landing. Posting anyway.' },
  { id: 'mine', name: 'The ore face', at: [221, 1.7, 152], r: 9, epic: true, likes: 12000, cap: 'It glows. I am told that is normal.' },
  { id: 'cascade', name: 'The cascade', at: [-12, 1.6, -216], r: 18, epic: true, likes: 15000, cap: 'Restricted area. Oops.' },
  { id: 'bunker', name: 'The old pool reactor', at: [-224, 0.9, 25], r: 15, epic: true, likes: 38000, cap: '1962 called. It still glows blue.' },
  { id: 'vault', name: 'The vault', at: [-219, 1.0, 33], r: 6, epic: true, likes: 21000, cap: 'The code was 92. Obviously.' },
  { id: 'duck', name: 'The duck', at: [-36, 0, -24], r: 9, likes: 7500, cap: 'Duck.' },
  { id: 'cat', name: 'The cat', at: [9.8, 2.2, -10.25], r: 9, likes: 9000, cap: 'Cat on the transformer. It does not care.' },
  { id: 'desk', name: 'The fuel desk', at: [246.5, 1.4, 31], r: 7, likes: 2400, cap: 'Sold a fuel assembly before lunch.' },
  { id: 'store', name: 'The store', at: [170.5, 1.4, -116], r: 12, likes: 2800, cap: 'Energy drink license acquired.' },
  { id: 'plant', name: 'The plant', at: [30, 4, -20], r: 140, minY: 25, epic: true, likes: 9000, cap: 'The whole plant from the air. Hard to believe it is one truckload.' },
  { id: 'deep', name: 'The deep stope', at: [224, -6.5, 188], r: 11, maxY: -5, any: true, epic: true, likes: 18000, cap: 'Eight metres down. The faces glow brighter here.' },
  { id: 'bigstore', name: 'The showroom', at: [179, 1.4, -131.5], r: 14, inside: [166, 192, -139.5, -123.5], likes: 4800, cap: 'Window shopping. The gold one.' },
  { id: 'ridge', name: 'The Ridge', at: [247, 4, -70], r: 42, epic: true, likes: 30000, cap: 'Bought the house. Kept the hard hat.' },
  { id: 'summit', name: 'The claim summit', at: [214, 9.5, 152], r: 7, minY: 7, any: true, epic: true, likes: 11000, cap: 'Top of the claim. The whole valley from one hill.' },
];
// one post cannot go viral on its own; the total needs most of the spots, well framed
const VIRAL_POST = 60000, VIRAL_TOTAL = 140000;
// the DOE-authorized reactors that reached criticality in 2026, in order (as of December 2026)
const CRITICAL = [
  { id: 'antares-mark-0', co: 'Antares Nuclear', rx: 'Mark-0', date: 'June 4, 2026', where: 'Idaho National Laboratory, Idaho', note: 'The first advanced reactor to go critical under the DOE Reactor Pilot Program, and the first privately developed non-light-water reactor to do so in the United States in four decades. Sodium heat pipes and TRISO fuel.' },
  { id: 'valar-ward-250', co: 'Valar Atomics', rx: 'Ward 250', date: 'June 18, 2026', where: 'Utah San Rafael Energy Lab, Emery County, Utah', note: 'The first DOE-authorized reactor built outside a national laboratory. It ran at full power, 100 kWt, on July 2.' },
  { id: 'deployable-unity', co: 'Deployable Energy', rx: 'Unity', date: 'June 30, 2026', where: 'Idaho National Laboratory, Idaho', note: 'The third DOE-authorized criticality, under the Nuclear Energy Launch Pad. It met the executive order goal of three before July 4.' },
  { id: 'aalo-x', co: 'Aalo Atomics', rx: 'Aalo-X', date: 'July 4, 2026, 00:20 MT', where: 'Idaho National Laboratory, Idaho', note: 'The fourth. A sodium-cooled critical test reactor, built in under a year on DOE land next to INL. From founding to fission in less than three years.' },
  { id: 'oklo-groves', co: 'Oklo', rx: 'Groves Isotope Test Reactor', date: 'August 5, 2026', where: 'Lockhart, Texas', note: 'The fifth, and the first DOE-authorized reactor to go critical on private land.' },
];

export function createQuests(ctx) {
  const { scene, M, G, mat, scenery, addBox, addSurf, makeDoor, doorLeaf, terrainY, litMat, TX, withSet, occluders, INDOORS, HARD, rigMats, helpers, secrets, dc, traffic, roadCar, POND } = ctx;
  const { solid, flush, room, canvasFace, plaque, hitbox, light, lampBox } = helpers;
  const S = { cash: 0, posts: [], hits: 0, drinks: 0, buzz: 0, fling: null, dazed: 0, honk: new Map(), side: 0, wasChute: false, wantPhoto: false, snapT: 0, feedOpen: false, examOpen: false, exam: null, shotFlash: 0, visited: new Set(), visitT: 0, placesOpen: true };
  const H = {}; // host hooks, set by bind()
  const rad = THREE.MathUtils.degToRad;
  const fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M' : n >= 1000 ? (n / 1000).toFixed(n >= 1e4 ? 0 : 1) + 'k' : String(Math.round(n)));
  const money = (n) => '$' + Math.round(n).toLocaleString('en-US');

  // ---------------------------------------------------------------- materials
  const dark = M.steelPaint(0x30363c), galv = M.galv(), panel = M.panel(0xb3b8bd, 10, 3), lit = litMat(), glass = M.glass();
  const terrazzo = mat(withSet(TX.concrete, 4, 4, { color: 0x4b4d52, metalness: 0, normalScale: 0.4 }));
  const checker = mat(withSet(TX.concrete, 6, 6, { color: 0xa39c8e, metalness: 0, normalScale: 0.5 }));
  const ceilMat = M.panel(0xd9dadc, 4, 4), whitePaint = M.steelPaint(0xe4e2dc), wood = mat(withSet(TX.paint, 3, 1, { color: 0x6b4a2c, metalness: 0, normalScale: 0.5 }));
  const brick = mat(withSet(TX.concrete, 5, 2, { color: 0x7a4a3a, metalness: 0, normalScale: 0.8 }));
  const asphalt = mat(withSet(TX.concrete, 8, 8, { color: 0x3a3a3c, metalness: 0, normalScale: 0.5 }));
  const steelBlue = M.steelPaint(0x4f5a66), red = M.steelPaint(0xb8302a), green = M.steelPaint(0x2f8a4a), plantMat = M.steelPaint(0x2f6b3a);
  const canMats = [0x1fd4ff, 0xff4fa3, 0xd5ff2a, 0xffb020].map((hex) => litMat(hex, 0.9));

  // ---------------------------------------------------------------- the fuel desk: a glass lobby against the south face of the tall office in the industrial park
  // (the yard between the warehouses is full of trailers; the pocket south of the tower is open ground, reached from the east)
  const FD = { x0: 243, x1: 250, z0: 29.7, z1: 36.3, h: 3.3 };
  function buildDesk() {
    const y0 = terrainY((FD.x0 + FD.x1) / 2, (FD.z0 + FD.z1) / 2);
    const dx0 = 245.9, dx1 = 247.1;
    room(FD.x0, FD.x1, FD.z0, FD.z1, y0, FD.h, panel, terrazzo, ceilMat, [{ wall: 's', a0: FD.x0 + 0.3, a1: dx0 - 0.1, y1: 2.9 }, { wall: 's', a0: dx0, a1: dx1, y1: 2.45 }, { wall: 's', a0: dx1 + 0.1, a1: FD.x1 - 0.3, y1: 2.9 }], 0.3);
    // curtain glass either side of the door
    [[FD.x0 + 0.3, dx0 - 0.1], [dx1 + 0.1, FD.x1 - 0.3]].forEach(([a0, a1]) => { solid(G.box(a1 - a0, 2.9, 0.06), glass, { x: (a0 + a1) / 2, y: y0 + 1.45, z: FD.z1 + 0.15 }); addBox(a0, a1, y0, y0 + 2.9, FD.z1 + 0.05, FD.z1 + 0.25); });
    makeDoor(scene, { kind: 'swing', hinge: [dx0, y0, FD.z1 + 0.15], axis: 'x', sign: 1, width: dx1 - dx0, height: 2.4, swingSign: -1, mesh: doorLeaf(dx1 - dx0, 2.4, M.steelPaint(0x2b2f36)), label: 'Fuel desk' });
    // the desk along the north wall, a lamp, a plant, a mat, the buyer behind the counter facing the door
    solid(G.box(2.6, 1.05, 0.7), dark, { x: 246.5, y: y0 + 0.525, z: FD.z0 + 1.6 }); solid(G.box(2.8, 0.05, 0.9), whitePaint, { x: 246.5, y: y0 + 1.07, z: FD.z0 + 1.6 }); addBox(245.2, 247.8, y0, y0 + 1.1, FD.z0 + 1.15, FD.z0 + 2.05);
    solid(G.cyl(0.04, 0.5, 8), galv, { x: 247.5, y: y0 + 1.35, z: FD.z0 + 1.5 }); solid(G.box(0.3, 0.14, 0.3), lit, { x: 247.5, y: y0 + 1.6, z: FD.z0 + 1.5 });
    solid(G.cyl(0.26, 0.5, 10), M.ceramic(0x8a6a4a), { x: FD.x1 - 0.7, y: y0 + 0.25, z: FD.z1 - 0.7 }); solid(G.sphere(0.5, 10), plantMat, { x: FD.x1 - 0.7, y: y0 + 0.95, z: FD.z1 - 0.7 });
    solid(G.box(1.4, 0.02, 2.2), M.steelPaint(0x222428), { x: 246.5, y: y0 + 0.11, z: FD.z1 - 1.4 });
    lampBox(246.5, y0 + FD.h - 0.06, FD.z0 + 2.2, 1.6, 0xfff1dc); lampBox(246.5, y0 + FD.h - 0.06, FD.z1 - 2.0, 1.6, 0xfff1dc); light(246.5, y0 + 2.9, 33, 0xfff1dc, 8, 12);
    // the company sign behind the desk, and the price board you can read
    const face = canvasFace(1024, 512, (g) => { g.fillStyle = '#14161a'; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#4fe0a8'; g.fillRect(64, 150, 14, 212); g.fillStyle = '#fffcf4'; g.font = '700 92px Inter, Aspekta, system-ui, sans-serif'; g.textBaseline = 'middle'; g.fillText('KESTREL', 110, 200); g.fillText('REACTOR CO.', 110, 300); g.fillStyle = '#9a9b9f'; g.font = '500 40px Inter, Aspekta, system-ui, sans-serif'; g.fillText('FUEL PROCUREMENT DESK  ·  BY APPOINTMENT ONLY', 110, 410); }, { emissive: 0.25 });
    scenery(new THREE.PlaneGeometry(3.6, 1.8), face, { x: 246.5, y: y0 + 2.1, z: FD.z0 + 0.18, cast: false });
    plaque(FD.x1 - 0.17, y0 + 1.55, 33.0, -Math.PI / 2, 'We buy', ['Uranium ore · $40 a cart', 'Yellowcake · $900 a drum', 'HALEU · $12,000 a canister', 'Fuel assembly · $80,000', 'Cash on the spot. No questions. Some paperwork.'], 1.3);
    const r = buildRig({ ...rigMats(), hivis: M.shirt(), hat: new THREE.MeshStandardMaterial({ color: 0x3a2a1e, roughness: 0.9 }) }, G, { hat: false });
    r.root.visible = true; r.root.position.set(246.5, y0, FD.z0 + 0.85); r.root.rotation.y = 0; poseRig(r, 0, 0); r.armL.rotation.x = r.armR.rotation.x = -0.6; r.foreL.rotation.x = r.foreR.rotation.x = -1.1; scene.add(r.root);
    r.root.traverse((o) => { if (o.isMesh) { o.userData.use = 'sell'; o.userData.name = 'Fuel buyer'; occluders.push(o); } });
    addBox(246.1, 246.9, y0, y0 + 1.8, FD.z0 + 0.5, FD.z0 + 1.15);
    HARD.push([FD.x0 - 0.5, FD.x1 + 0.5, FD.z0 - 0.5, FD.z1 + 0.5]); INDOORS.push([FD.x0, FD.x1, FD.z0, FD.z1]);
    // a paved path from the open ground east of the tower to the door
    solid(G.box(18, 0.05, 2.4), asphalt, { x: FD.x1 + 8, y: y0 + 0.02, z: FD.z1 + 1.6 }); solid(G.box(6, 0.05, 3), asphalt, { x: 246.5, y: y0 + 0.02, z: FD.z1 + 1.6 });
  }

  // ---------------------------------------------------------------- the store: a roadside shop at the edge of town, east of the highway
  const ST = { x0: 166, x1: 175, z0: -120.5, z1: -111.5, h: 3.2 };
  function buildStore() {
    const y0 = terrainY((ST.x0 + ST.x1) / 2, (ST.z0 + ST.z1) / 2), dz0 = -116.7, dz1 = -115.5;
    solid(G.box(6.5, 0.06, 14), asphalt, { x: ST.x0 - 3.0, y: y0 + 0.02, z: -116 }); addSurf(ST.x0 - 6.3, ST.x0 + 0.5, -123, -109, y0 + 0.05);
    room(ST.x0, ST.x1, ST.z0, ST.z1, y0, ST.h, brick, checker, ceilMat, [{ wall: 'w', a0: ST.z0 + 0.6, a1: dz0 - 0.1, y1: 2.5 }, { wall: 'w', a0: dz0, a1: dz1, y1: 2.3 }, { wall: 'w', a0: dz1 + 0.1, a1: ST.z1 - 0.6, y1: 2.5 }], 0.3);
    [[ST.z0 + 0.6, dz0 - 0.1], [dz1 + 0.1, ST.z1 - 0.6]].forEach(([a0, a1]) => { solid(G.box(0.06, 1.6, a1 - a0), glass, { x: ST.x0 - 0.15, y: y0 + 1.7, z: (a0 + a1) / 2 }); solid(G.box(0.3, 0.9, a1 - a0), brick, { x: ST.x0 - 0.15, y: y0 + 0.45, z: (a0 + a1) / 2 }); addBox(ST.x0 - 0.3, ST.x0, y0, y0 + 2.5, a0, a1); });
    makeDoor(scene, { kind: 'swing', hinge: [ST.x0 - 0.15, y0, dz0], axis: 'z', sign: 1, width: dz1 - dz0, height: 2.25, swingSign: 1, mesh: doorLeaf(dz1 - dz0, 2.25, M.steelPaint(0x8a2a22)), label: 'Half-Life Mart' });
    // the fascia sign over the front, lit
    const fascia = canvasFace(1024, 256, (g) => { g.fillStyle = '#1b1612'; g.fillRect(0, 0, 1024, 256); g.fillStyle = '#ffd040'; g.font = '800 104px Inter, Aspekta, system-ui, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText('HALF-LIFE MART', 512, 108); g.fillStyle = '#9fe6ff'; g.font = '600 42px Inter, Aspekta, system-ui, sans-serif'; g.fillText('OPEN 24 H  ·  ICE  ·  ENERGY DRINKS  ·  EXAMS', 512, 206); }, { emissive: 0.5 });
    solid(G.box(0.3, 0.9, ST.z1 - ST.z0 + 0.6), dark, { x: ST.x0 - 0.3, y: y0 + ST.h + 0.1, z: -116 });
    scenery(new THREE.PlaneGeometry(ST.z1 - ST.z0 + 0.2, 0.8), fascia, { x: ST.x0 - 0.47, y: y0 + ST.h + 0.1, z: -116, ry: -Math.PI / 2, cast: false });
    lampBox(ST.x0 - 0.6, y0 + 2.75, -116, 1.4, 0xfff6e6);
    // counter, till, clerk
    solid(G.box(0.7, 1.0, 3.0), wood, { x: ST.x1 - 1.5, y: y0 + 0.5, z: -116 }); solid(G.box(0.9, 0.05, 3.2), whitePaint, { x: ST.x1 - 1.5, y: y0 + 1.02, z: -116 }); addBox(ST.x1 - 1.95, ST.x1 - 1.05, y0, y0 + 1.05, -117.6, -114.4);
    solid(G.box(0.36, 0.3, 0.42), dark, { x: ST.x1 - 1.5, y: y0 + 1.2, z: -115.0 }); solid(G.box(0.3, 0.2, 0.02), litMat(0x9fe6ff, 0.8), { x: ST.x1 - 1.69, y: y0 + 1.25, z: -115.0, ry: 0 });
    const r = buildRig({ ...rigMats(), hivis: M.steelPaint(0x2b6f8a), hat: new THREE.MeshStandardMaterial({ color: 0x8a2a22, roughness: 0.9 }) }, G);
    r.root.visible = true; r.root.position.set(ST.x1 - 0.8, y0, -116); r.root.rotation.y = -Math.PI / 2; poseRig(r, 0, 0); r.armL.rotation.x = -0.4; r.armR.rotation.x = -0.9; r.foreR.rotation.x = -1.0; scene.add(r.root);
    r.root.traverse((o) => { if (o.isMesh) { o.userData.use = 'clerk'; o.userData.name = 'Store clerk'; occluders.push(o); } });
    addBox(ST.x1 - 1.1, ST.x1 - 0.5, y0, y0 + 1.8, -116.4, -115.6);
    // the drinks fridge on the north wall: a lit box with shelves of cans
    const fx = ST.x0 + 3.2, fz = ST.z0 + 0.55;
    // a hollow cabinet: back, sides, top and base, so the cans show through the glass door
    solid(G.box(2.0, 2.1, 0.06), whitePaint, { x: fx, y: y0 + 1.05, z: fz - 0.37 }); [-0.97, 0.97].forEach((dx) => solid(G.box(0.06, 2.1, 0.8), whitePaint, { x: fx + dx, y: y0 + 1.05, z: fz }));
    solid(G.box(2.0, 0.1, 0.8), whitePaint, { x: fx, y: y0 + 2.05, z: fz }); solid(G.box(2.0, 0.3, 0.8), whitePaint, { x: fx, y: y0 + 0.15, z: fz }); solid(G.box(1.8, 1.7, 0.03), glass, { x: fx, y: y0 + 1.15, z: fz + 0.38 });
    [0.5, 1.0, 1.5].forEach((sy) => { solid(G.box(1.8, 0.03, 0.6), galv, { x: fx, y: y0 + sy, z: fz }); for (let i = 0; i < 7; i++) solid(G.cyl(0.06, 0.24, 8), canMats[(i + Math.round(sy * 2)) % 4], { x: fx - 0.78 + i * 0.26, y: y0 + sy + 0.14, z: fz + 0.05 }); });
    solid(G.box(1.8, 0.05, 0.08), lit, { x: fx, y: y0 + 2.0, z: fz + 0.36 });
    const fb = hitbox(fx, y0 + 1.1, fz + 0.5, 2.0, 2.0, 0.3, { use: 'fridge', name: 'Energy drinks' }); fb.userData.questBox = true;
    addBox(fx - 1.0, fx + 1.0, y0, y0 + 2.1, fz - 0.4, fz + 0.45);
    // snack shelf on the south wall, for life
    for (let k = 0; k < 3; k++) { solid(G.box(3.0, 0.04, 0.4), galv, { x: ST.x0 + 3.6, y: y0 + 0.6 + k * 0.5, z: ST.z1 - 0.45 }); for (let i = 0; i < 8; i++) solid(G.box(0.22, 0.3, 0.14), [red, green, steelBlue, M.steelPaint(0xe0b31e)][(i + k) % 4], { x: ST.x0 + 2.25 + i * 0.38, y: y0 + 0.77 + k * 0.5, z: ST.z1 - 0.45 }); }
    addBox(ST.x0 + 2.0, ST.x0 + 5.2, y0, y0 + 1.8, ST.z1 - 0.7, ST.z1);
    // the exam kiosk: a pedestal with a screen. E starts the exam.
    const kx = ST.x0 + 6.6, kz = ST.z1 - 1.3;
    // the kiosk faces north, into the room; the screen tilts back toward the wall
    solid(G.box(0.5, 1.0, 0.4), dark, { x: kx, y: y0 + 0.5, z: kz }); solid(G.box(0.7, 0.5, 0.06), dark, { x: kx, y: y0 + 1.28, z: kz, rx: 0.35 });
    const screen = canvasFace(512, 320, (g) => { g.fillStyle = '#071a14'; g.fillRect(0, 0, 512, 320); g.fillStyle = '#4fe0a8'; g.font = '700 46px Inter, Aspekta, system-ui, sans-serif'; g.textBaseline = 'middle'; g.fillText('NUCLEAR HISTORY', 36, 90); g.fillText('EXAM', 36, 150); g.fillStyle = '#9ad7c0'; g.font = '500 30px Inter, Aspekta, system-ui, sans-serif'; g.fillText('5 questions · 4 to pass · touch to begin', 36, 250); }, { emissive: 0.6 });
    const sc = scenery(new THREE.PlaneGeometry(0.62, 0.4), screen, { x: kx, y: y0 + 1.29, z: kz - 0.04, rx: 0.35, ry: Math.PI, cast: false }); sc.userData.use = 'exam'; sc.userData.name = 'Exam kiosk'; occluders.push(sc);
    addBox(kx - 0.3, kx + 0.3, y0, y0 + 1.5, kz - 0.25, kz + 0.25);
    // the wall of criticality: the DOE-authorized reactors that went critical in 2026, one frame each
    const plate = canvasFace(1024, 128, (g) => { g.fillStyle = '#1b1612'; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#ffd040'; g.font = '700 54px Inter, Aspekta, system-ui, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText('WENT CRITICAL  ·  DOE-AUTHORIZED  ·  2026', 512, 64); }, { emissive: 0.35 });
    scenery(new THREE.PlaneGeometry(3.6, 0.45), plate, { x: 173.0, y: y0 + 2.25, z: ST.z0 + 0.17, cast: false });
    CRITICAL.forEach((c, i) => {
      const x = 171.5 + i * 0.75;
      solid(G.box(0.68, 0.52, 0.04), dark, { x, y: y0 + 1.6, z: ST.z0 + 0.19 });
      const face = canvasFace(512, 384, (g) => { g.fillStyle = '#0f1216'; g.fillRect(0, 0, 512, 384); g.fillStyle = '#4fe0a8'; g.fillRect(28, 40, 8, 110); g.fillStyle = '#fffcf4'; g.textBaseline = 'top'; g.font = '700 44px Inter, Aspekta, system-ui, sans-serif'; g.fillText(c.co, 54, 40); g.font = '500 34px Inter, Aspekta, system-ui, sans-serif'; g.fillStyle = '#d9dadc'; g.fillText(c.rx, 54, 100); g.fillStyle = '#9a9b9f'; g.font = '500 26px Inter, Aspekta, system-ui, sans-serif'; g.fillText('Critical ' + c.date, 54, 200); const w = c.where.split(',')[0]; g.fillText(w, 54, 240); g.fillStyle = '#4fe0a8'; g.font = '600 22px Inter, Aspekta, system-ui, sans-serif'; g.fillText('No. ' + (i + 1) + ' of 5', 54, 320); }, { emissive: 0.3 });
      const m = scenery(new THREE.PlaneGeometry(0.6, 0.45), face, { x, y: y0 + 1.6, z: ST.z0 + 0.215, cast: false });
      m.userData.use = 'read'; m.userData.name = c.co + ' · ' + c.rx; m.userData.text = `<b>${c.co} · ${c.rx}</b> · Critical ${c.date} · ${c.where}. ${c.note}`; occluders.push(m);
      // a real photo replaces the card when photos/critical/<id>.jpg exists in the repo
      new THREE.TextureLoader().load(`photos/critical/${c.id}.jpg`, (tex) => { tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; face.map = tex; face.emissiveMap = tex; face.emissiveIntensity = 0.15; face.needsUpdate = true; }, undefined, () => {});
    });
    plaque(ST.x1 - 0.17, y0 + 1.9, -113.2, -Math.PI / 2, 'House rules', ['Energy drinks go to certificate holders only.', 'The nuclear history exam is at the kiosk.', 'Four of five to pass. Retakes are free.', 'First can is on the house with a fresh certificate.', 'After that, $4. We take uranium money.'], 1.2);
    lampBox(ST.x0 + 2.5, y0 + ST.h - 0.06, -116, 1.6, 0xfff6e6); lampBox(ST.x1 - 2.5, y0 + ST.h - 0.06, -116, 1.6, 0xfff6e6); light(ST.x0 + 4.5, y0 + 2.8, -116, 0xfff6e6, 9, 12);
    HARD.push([ST.x0 - 6.5, ST.x1 + 0.5, ST.z0 - 0.5, ST.z1 + 0.5]); INDOORS.push([ST.x0, ST.x1, ST.z0, ST.z1]);
  }
  buildDesk(); buildStore(); flush();

  // ---------------------------------------------------------------- places to visit: a short list on screen that ticks off as you reach each one
  const inRect = (p, x0, x1, z0, z1) => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1;
  const TURB = SPOTS.find((x) => x.id === 'turbines').at;
  const VISITS = [
    { id: 'hall', name: 'Reactor hall', at: [3, 1, 0], test: (p) => inRect(p, -6.5, 12.5, -6, 6) && p.y < 5 },
    { id: 'silotop', name: 'Silo top deck', at: [0, 7, 0], test: (p) => p.y > 6 && Math.hypot(p.x, p.z) < 3.6 },
    { id: 'control', name: 'Control room', at: [40, 1.2, 9.5], test: (p) => inRect(p, 33, 47, 6.9, 12.3) },
    { id: 'datahall', name: 'Data hall', at: [20, 1.2, -55], test: (p) => inRect(p, dc.HX0, dc.HX1, dc.HZ0, dc.HZ1) && p.y < 5 },
    { id: 'dcroof', name: 'Data hall roof', at: [20, 10, -55], test: (p) => inRect(p, dc.HX0, dc.HX1, dc.HZ0, dc.HZ1) && p.y > dc.HH - 1.5 },
    { id: 'casks', name: 'Cask pad', at: [-12, 1, -14.5], test: (p) => Math.hypot(p.x + 12, p.z + 14.5) < 10 },
    { id: 'park', name: 'Reactor park', at: [108.5, 1.2, -22], test: (p) => [[91, -1.5], [108.5, -22], [96.5, -44.5]].some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 14) },
    { id: 'airfield', name: 'Airfield', at: [62, 1, 48], test: (p) => Math.hypot(p.x - 62, p.z - 48) < 26 },
    { id: 'pond', name: 'The pond', at: [POND.x, 0, POND.z], test: (p) => Math.hypot((p.x - POND.x) / (POND.rx + 6), (p.z - POND.z) / (POND.rz + 6)) < 1 },
    { id: 'turbines', name: 'Wind farm', at: [-186, 2, -108], test: (p) => TURB.some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 25) },
    { id: 'store', name: 'Half-Life Mart', hidden: true, at: [162, 1.2, -116], test: (p) => inRect(p, ST.x0 - 8, ST.x1 + 1, ST.z0 - 2, ST.z1 + 2) },
    { id: 'desk', name: 'Fuel desk', hidden: true, at: [246.5, 1.4, 31], test: (p) => inRect(p, FD.x0, FD.x1, FD.z0, FD.z1 + 3) },
    { id: 'mine', name: 'Claim No. 92', hidden: true, at: [196, 1.5, 152], test: (p) => p.x > 193 && p.x < 237 && Math.abs(p.z - 152) < 14 },
    { id: 'cascade', name: 'Enrichment hall', hidden: true, at: [-12, 1.6, -216], test: (p) => inRect(p, -32, 8, -223, -207) },
    { id: 'bunker', name: 'ATX-1 bunker', hidden: true, at: [-224, 0.9, 25], test: (p) => inRect(p, -228, -205, 18.5, 34.5) },
    { id: 'deep', name: 'The deep stope', hidden: true, at: [224, -6.5, 188], test: (p) => p.y < -5 && inRect(p, 214, 234, 181, 195) },
    { id: 'summit', name: 'The claim summit', hidden: true, at: [214, 9.5, 152], test: (p) => p.y > 7.5 && Math.hypot(p.x - 214, p.z - 152) < 6 },
    { id: 'bigstore', name: 'Critical Mass', hidden: true, at: [162, 1.2, -131.5], test: (p) => inRect(p, 157, 193, -140.5, -122.5) },
    { id: 'ridge', name: 'The Ridge', hidden: true, at: [212, 1.2, -62], test: (p) => inRect(p, 216, 262, -84, -40) },
  ];
  function renderPlaces() { H.onVisits?.(); }
  function checkPlaces(W) {
    if (W.state.vehicle) return;
    const p = W.state.pos;
    for (const v of VISITS) { if (S.visited.has(v.id) || !v.test(p)) continue; S.visited.add(v.id); H.save?.('visited', [...S.visited]); renderPlaces(v.id); H.audio?.chime?.(); H.onVisit?.(v); if (v.hidden) H.gain?.(`Found · ${v.name}`, 'place'); }
  }

  // ---------------------------------------------------------------- objectives
  const OBJ = [
    { id: 'sell', name: 'Sell uranium to a reactor company', secret: true },
    { id: 'exam', name: 'Pass the nuclear history exam', secret: true },
    { id: 'drink', name: 'Buy an energy drink in town', secret: true },
    { id: 'viral', name: 'Go viral on Y with a photo', secret: true },
    { id: 'roofdrop', name: 'Parachute onto the data hall roof', secret: true },
    { id: 'lookboth', name: 'Cross the highway on foot', secret: true },
    { id: 'swim', name: 'Swim in the pond', secret: true },
    { id: 'fence', name: 'Climb a fence', secret: true },
  ];

  // ---------------------------------------------------------------- the reticle: labels and E
  function label(t) {
    const has = (k) => H.walk?.has(k), st = secrets.state.stock;
    switch (t.use) {
      case 'sell': { const total = saleTotal(st); return ['Fuel buyer', total ? `Sell · ${money(total)}` : 'Nothing to sell · bring ore, yellowcake, HALEU or fuel']; }
      case 'clerk': return ['Store clerk', 'Talk'];
      case 'fridge': return has('exam') ? [S.drinks ? `FAST NEUTRON · ${money(DRINK)}` : 'FAST NEUTRON · first can free', S.drinks && S.cash < DRINK ? `Not enough cash · you have ${money(S.cash)}` : 'Buy'] : ['Energy drinks', 'Certificate holders only · take the exam at the kiosk'];
      case 'exam': return ['Exam kiosk', has('exam') ? 'Passed · retake for fun' : 'Take the exam'];
      default: return null;
    }
  }
  /** Adds (or spends) cash. quiet skips the pill and the save, for the payroll tick; the host saves cash on its own clock. */
  function addCash(n, why, o = {}) { if (!n) return; S.cash = Math.max(0, S.cash + n); refreshHud(); if (o.quiet) return; H.save?.('cash', S.cash); if (n > 0) H.gain?.(`+${money(n)}${why ? ' · ' + why : ''}`, 'cash'); else H.gain?.(`${money(n)}${why ? ' · ' + why : ''}`, 'spend'); }
  function saleTotal(st) { return st.ore * PRICES.ore + st.cake * PRICES.cake + st.haleu * PRICES.haleu + st.fuel * PRICES.fuel; }
  function interact(t) {
    const { walk, toast, audio, objectives } = H; if (!t.use) return false;
    if (t.use === 'sell') {
      const st = secrets.state.stock, total = saleTotal(st);
      if (!total) { toast('The buyer looks at your empty hands. "Come back with product. Ore is fine. Assemblies are better."'); return true; }
      const parts = []; for (const k of ['ore', 'cake', 'haleu', 'fuel']) if (st[k]) parts.push(`${st[k]} ${PRICE_NAMES[k]}${k === 'fuel' ? (st[k] > 1 ? 'ies' : 'y') : ''}`);
      for (const k of ['ore', 'cake', 'haleu', 'fuel']) st[k] = 0; secrets.refreshStock();
      addCash(total, 'fuel sale');
      toast(`<b>Sold</b> · ${parts.join(', ')} · ${money(total)} wired to your account. "Pleasure doing business."`, true); audio.click(); objectives.complete('sell'); return true;
    }
    if (t.use === 'clerk') {
      const has = walk.has('exam');
      toast(has ? (S.drinks ? `"Back again. Fridge is on the left. ${money(DRINK)} a can, and you have ${money(S.cash)}."` : '"Certificate holder. First can is on the house. Fridge on the left."') : '"Energy drinks are for certificate holders. The exam is on the kiosk by the snacks. Four of five."'); audio.click(); return true;
    }
    if (t.use === 'fridge') {
      if (!walk.has('exam')) { toast('The fridge is locked. A card on the door reads: certificate holders only. The kiosk is by the snacks.'); return true; }
      if (S.drinks && S.cash < DRINK) { toast(`A can is ${money(DRINK)}. You have ${money(S.cash)}. The fuel desk in the industrial park pays cash for uranium.`); return true; }
      if (S.drinks) { S.cash -= DRINK; H.save?.('cash', S.cash); }
      S.drinks++; H.save?.('drinks', S.drinks); S.buzz = 90; refreshHud(); H.gain?.(S.drinks > 1 ? `FAST NEUTRON · -${money(DRINK)}` : 'FAST NEUTRON · on the house', 'buzz');
      toast(`<b>FAST NEUTRON</b> · ${S.drinks === 1 ? 'on the house. ' : ''}Ninety seconds of extra speed. It tastes like static.`, true); audio.click(); objectives.complete('drink'); return true;
    }
    if (t.use === 'exam') { openExam(); return true; }
    return false;
  }

  // ---------------------------------------------------------------- the exam
  const $ = (s) => document.querySelector(s);
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function openExam() {
    const el = $('#exam'); if (!el) return;
    S.exam = { qs: shuffle(BANK.slice()).slice(0, 5), i: 0, right: 0, locked: false }; S.examOpen = true;
    el.classList.remove('hidden'); document.body.classList.add('keypadOpen'); if (document.pointerLockElement) document.exitPointerLock(); if (H.walk) H.walk.state.frozen = true;
    renderExam();
  }
  function closeExam() { const el = $('#exam'); if (el) el.classList.add('hidden'); document.body.classList.remove('keypadOpen'); S.examOpen = false; if (H.walk) H.walk.state.frozen = false; }
  function renderExam() {
    const E = S.exam, body = $('#examBody'); if (!E || !body) return;
    if (E.i >= E.qs.length) {
      const pass = E.right >= 4, had = H.walk?.has('exam');
      body.innerHTML = `<p class="exQ">${E.right} of 5.</p><p class="exRes">${pass ? (had ? 'Still certified. The clerk nods.' : 'Certificate issued. The fridge is yours.') : 'Not yet. Four of five earns the certificate. Retakes are free.'}</p><button class="kpKey kpOk exBtn" data-x="close">${pass ? 'Done' : 'Try again'}</button>`;
      $('#examStep').textContent = pass ? 'Passed' : 'Failed';
      if (pass && !had) { H.walk.grant('exam'); H.saveInv?.(); H.objectives.complete('exam'); H.gain?.('Nuclear history certificate', 'item'); H.toast?.('<b>Certificate</b> · nuclear history, passed. Energy drinks unlocked.', true); H.audio?.click(); }
      return;
    }
    const q = E.qs[E.i], opts = shuffle(q.a.map((text, k) => ({ text, ok: k === 0 })));
    $('#examStep').textContent = `Question ${E.i + 1} of 5`;
    body.innerHTML = `<p class="exQ">${q.q}</p>` + opts.map((o, k) => `<button class="kpKey exOpt" data-ok="${o.ok ? 1 : 0}" data-k="${k}">${o.text}</button>`).join('') + `<p class="kpMsg" id="examMsg">Score: ${E.right} right so far.</p>`;
    E.locked = false;
  }
  function examClick(ev) {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.x === 'close') { if (S.exam && S.exam.right < 4) { S.exam = { qs: shuffle(BANK.slice()).slice(0, 5), i: 0, right: 0, locked: false }; renderExam(); } else closeExam(); return; }
    const E = S.exam; if (!E || E.locked || b.dataset.ok === undefined) return;
    E.locked = true; const ok = b.dataset.ok === '1'; if (ok) E.right++;
    document.querySelectorAll('#examBody .exOpt').forEach((o) => { if (o.dataset.ok === '1') o.classList.add('exRight'); else if (o === b) o.classList.add('exWrong'); o.disabled = true; });
    $('#examMsg').textContent = ok ? 'Right.' : 'No. The right answer is marked.'; H.audio?.click();
    setTimeout(() => { E.i++; renderExam(); }, ok ? 650 : 1500);
  }

  // ---------------------------------------------------------------- the camera and the feed
  const thumb = document.createElement('canvas'); thumb.width = 320; thumb.height = 180;
  function takePhoto() { if (!H.walk?.active) return; S.wantPhoto = true; }
  /** Called by the host right after the frame is drawn, while the drawing buffer is still there. */
  function afterRender(canvas) {
    if (!S.wantPhoto) return; S.wantPhoto = false;
    const g = thumb.getContext('2d'); const ar = canvas.width / canvas.height, tw = ar >= 16 / 9 ? 180 * ar : 320, th = ar >= 16 / 9 ? 180 : 320 / ar; g.drawImage(canvas, (320 - tw) / 2, (180 - th) / 2, tw, th);
    const img = thumb.toDataURL('image/jpeg', 0.55);
    post(scoreShot(), img);
  }
  const _f = new THREE.Vector3(), _d = new THREE.Vector3();
  function scoreShot() {
    const W = H.walk, p = W.state.pos, cam = H.camera; cam.getWorldDirection(_f);
    let best = null, bestQ = 1, quality = 1;
    for (const s of SPOTS) {
      let ok = false; quality = 1;
      if (s.self === 'plane') ok = !!(W.state.vehicle && W.state.vehicle.type === 'plane' && W.state.vehicle.airborne);
      else if (s.self === 'chute') ok = !!W.state.chute;
      else {
        if (s.minY !== undefined && p.y < s.minY) continue;
        if (s.maxY !== undefined && p.y > s.maxY) continue;
        if (s.inside && !(p.x > s.inside[0] && p.x < s.inside[1] && p.z > s.inside[2] && p.z < s.inside[3])) continue;
        const ats = Array.isArray(s.at[0]) ? s.at : [s.at];
        for (const a of ats) {
          const ax = a[0], ay = a.length > 2 ? a[1] : p.y + 1, az = a.length > 2 ? a[2] : a[1];
          const d = Math.hypot(ax - p.x, az - p.z); if (d > s.r) continue;
          _d.set(ax - cam.position.x, ay - cam.position.y, az - cam.position.z).normalize();
          if (s.any) { ok = true; quality = 1 - 0.3 * Math.min(1, d / s.r); break; } // an enclosed place: any direction shows it
          const lim = Math.cos(rad(d < 3 ? 70 : 38)), dot = _d.dot(_f);
          if (dot > lim) { ok = true; quality = (0.55 + 0.45 * Math.min(1, (dot - lim) / (1 - lim))) * (1 - 0.4 * Math.min(1, Math.max(0, (d - s.r * 0.35) / (s.r * 0.65)))); break; } // centred and close scores best
        }
      }
      if (ok && (!best || s.likes > best.likes)) { best = s; bestQ = quality; }
    }
    const seen = new Set(S.posts.map((x) => x.id));
    if (!best) return { id: 'misc', name: 'A photo', cap: ['Nice sky.', 'Golden hour again.', 'Just vibes.', 'Walked here.'][Math.floor(Math.random() * 4)], likes: Math.round(120 + Math.random() * 600) };
    const fresh = !seen.has(best.id);
    return { id: best.id, name: best.name, cap: fresh ? best.cap : best.cap + ' (again)', fresh, epic: !!best.epic, likes: Math.round(best.likes * bestQ * (0.9 + Math.random() * 0.2) * (fresh ? 1 : 0.05)) };
  }
  function post(shot, img) {
    const p = { id: shot.id, name: shot.name, cap: shot.cap, likes: shot.likes, shown: 0, img, t: Date.now() };
    S.posts.unshift(p); if (S.posts.length > 12) S.posts.length = 12; savePosts(); S.shotFlash = 1;
    H.audio?.click(); H.toast?.(`<b>Posted to Y</b> · ${shot.name} · ${fmt(shot.likes)} likes and climbing`, true); H.gain?.(`Y · +${fmt(shot.likes)} likes`, 'post');
    if (shot.epic) {
      const pick = (r) => Math.round(r[0] + Math.random() * (r[1] - r[0]));
      if (Math.random() < JACKPOT) { const ad = Math.round(pick(JACKPOT_PAY) / 1000) * 1000; setTimeout(() => { addCash(ad, 'a brand bought the shot'); H.toast?.(`<b>Sold</b> · a brand bought ${shot.name} for ${money(ad)}. That does not happen often.`, true); }, 1200); }
      else if (shot.fresh) { const ad = Math.round(pick(EPIC_FRESH) / 10) * 10; setTimeout(() => addCash(ad, 'Y ad money'), 1200); }
      else if (Math.random() < 0.5) { const ad = pick(EPIC_AGAIN); setTimeout(() => addCash(ad, 'Y ad money'), 1200); }
    }
    const total = S.posts.reduce((a, x) => a + x.likes, 0);
    const viralDone = H.objectives.list().some((o) => o.id === 'viral' && o.done);
    if ((shot.likes >= VIRAL_POST || total >= VIRAL_TOTAL) && !viralDone) { setTimeout(() => { H.toast?.(`<b>Viral</b> · ${shot.name} is everywhere. ${fmt(total / 30)} followers and climbing.`, true); H.objectives.complete('viral'); }, 2500); }
    if (S.feedOpen) renderFeed();
    refreshHud();
  }
  function savePosts() { H.save?.('posts', S.posts.map(({ id, name, cap, likes, img, t }) => ({ id, name, cap, likes, img, t }))); }
  function openFeed() { const el = $('#feed'); if (!el) return; S.feedOpen = true; el.classList.remove('hidden'); document.body.classList.add('keypadOpen'); if (document.pointerLockElement) document.exitPointerLock(); if (H.walk) H.walk.state.frozen = true; renderFeed(); }
  function closeFeed() { const el = $('#feed'); if (el) el.classList.add('hidden'); document.body.classList.remove('keypadOpen'); S.feedOpen = false; if (H.walk) H.walk.state.frozen = false; }
  function renderFeed() {
    const list = $('#feedList'); if (!list) return;
    const total = S.posts.reduce((a, x) => a + x.likes, 0);
    $('#feedFollowers').textContent = fmt(total / 30) + ' followers';
    $('#feedViral').classList.toggle('hidden', !(S.posts.some((x) => x.likes >= VIRAL_POST) || total >= VIRAL_TOTAL));
    if (!S.posts.length) { list.innerHTML = '<p class="feedEmpty">No posts yet. Press C to take a photo. Special places score big.</p>'; return; }
    list.innerHTML = S.posts.map((p, i) => `<article class="post"><div class="postHead"><span class="avatar"></span><span class="handle"><b>you</b> @visitor · ${ago(p.t)}</span></div><p class="postCap">${p.cap}</p><img src="${p.img}" alt="" class="postImg"><div class="postStats"><span data-i="${i}" class="likes">♥ ${fmt(p.shown)}</span><span>↻ ${fmt(p.shown / 6)}</span><span class="spot">${p.name}</span></div></article>`).join('');
  }
  function ago(t) { const s = Math.max(1, (Date.now() - t) / 1000); return s < 60 ? `${Math.round(s)}s` : s < 3600 ? `${Math.round(s / 60)}m` : s < 86400 ? `${Math.round(s / 3600)}h` : `${Math.round(s / 86400)}d`; }
  function tickFeed(dt) {
    let dirty = false;
    for (const p of S.posts) { if (p.shown < p.likes) { p.shown = Math.min(p.likes, p.shown + Math.max(p.likes * dt * 0.12, 1)); dirty = true; } }
    if (!dirty || !S.feedOpen) return;
    document.querySelectorAll('#feedList .likes').forEach((el) => { const p = S.posts[+el.dataset.i]; if (p) { el.textContent = `♥ ${fmt(p.shown)}`; el.nextElementSibling.textContent = `↻ ${fmt(p.shown / 6)}`; } });
  }

  // ---------------------------------------------------------------- traffic: honks when you stand in the road, a hit if you stay
  const HWY_X = 150;
  function updateTraffic(dt, W) {
    const p = W.state.pos; if (W.state.vehicle || W.state.chute) return;
    if (S.fling) {
      const F = S.fling; F.t += dt; p.x += F.vx * dt; p.z += F.vz * dt; F.vx *= Math.max(0, 1 - 2.6 * dt); F.vz *= Math.max(0, 1 - 2.6 * dt);
      if (F.t > 0.9 && W.state.grounded) { S.fling = null; S.dazed = 0.8; }
      return;
    }
    if (S.dazed > 0) { S.dazed -= dt; if (S.dazed <= 0) W.state.frozen = false; return; }
    // the access-road car
    if (roadCar && roadCar.visible && Math.abs(p.z - roadCar.position.z) < 1.15 && Math.abs(p.x - roadCar.position.x) < 2.4) return hit(1, 0, 6, W);
    // highway traffic
    if (traffic && Math.abs(p.x - HWY_X) < 9.5) {
      for (const st of traffic.states) {
        const dx = p.x - st.lane, dz = p.z - st.z;
        if (Math.abs(dx) < 1.2 && Math.abs(dz) < 2.5) return hit(0, st.dir, 4 + st.v * 0.45, W);
        // a car coming at you honks once from 30 m out
        if (Math.abs(dx) < 1.8 && dz * st.dir > 8 && dz * st.dir < 34) { const k = S.honk.get(st); if (!k || performance.now() - k > 4000) { S.honk.set(st, performance.now()); H.audio?.horn(); } }
      }
    }
    // crossing the highway on foot
    const side = p.x < HWY_X - 11 ? -1 : p.x > HWY_X + 11 ? 1 : 0;
    if (side && S.side && side !== S.side) H.objectives.complete('lookboth');
    if (side) S.side = side;
  }
  function hit(dx, dz, speed, W) {
    S.fling = { vx: dx * speed, vz: dz * speed, t: 0 }; W.state.vy = 4.5; W.state.grounded = false; W.state.frozen = true; W.state.keys.clear();
    S.hits++; H.save?.('hits', S.hits);
    const fl = $('#hitFlash'); if (fl) { fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go'); }
    H.audio?.footstep(true); H.audio?.horn();
    H.toast?.(`<b>Hit by a car</b> · ${['look both ways.', 'the highway is not a sidewalk.', 'the drivers out here do not slow down.', `that is ${S.hits} times now.`][Math.min(3, S.hits - 1)]}`);
  }

  // ---------------------------------------------------------------- per frame
  function refreshHud() {
    if (H.cashEl) { H.cashEl.textContent = money(S.cash); H.cashEl.classList.toggle('hidden', S.cash <= 0); }
    if (H.buzzEl) { H.buzzEl.textContent = `⚡ ${Math.ceil(S.buzz)} s`; H.buzzEl.classList.toggle('hidden', S.buzz <= 0); }
  }
  const BASE = { walk: PLAYER.walk, run: PLAYER.run };
  function update(dt, W) {
    if (S.shotFlash > 0) { S.shotFlash = Math.max(0, S.shotFlash - dt * 5); const sh = $('#shutter'); if (sh) sh.style.opacity = String(S.shotFlash * 0.9); }
    tickFeed(dt);
    if (S.buzz > 0) { S.buzz -= dt; PLAYER.walk = BASE.walk * 1.3; PLAYER.run = BASE.run * 1.3; if (Math.floor(S.buzz) !== Math.floor(S.buzz + dt)) refreshHud(); if (S.buzz <= 0) { PLAYER.walk = BASE.walk; PLAYER.run = BASE.run; H.toast?.('The FAST NEUTRON wears off. Legs back to normal.'); refreshHud(); } }
    if (!W || !W.active) { S.wasChute = false; return; }
    // a parachute landing on the data hall roof
    const ch = !!W.state.chute;
    if (S.wasChute && !ch) { const p = W.state.pos; if (p.x > dc.HX0 && p.x < dc.HX1 && p.z > dc.HZ0 && p.z < dc.HZ1 && p.y > dc.HH - 1.5) { const first = H.objectives.complete('roofdrop'); H.toast?.(first ? '<b>Rooftop delivery</b> · you parachuted onto the data hall. The ladder down is at the north-west corner.' : 'On the data hall roof again. The ladder is at the north-west corner.', first); } }
    S.wasChute = ch;
    if ((S.visitT += dt) > 0.4) { S.visitT = 0; checkPlaces(W); }
    updateTraffic(dt, W);
  }
  function onKey(k) {
    if (S.examOpen || S.feedOpen) { if (k === 'escape' || (k === 'x' && S.feedOpen)) { closeExam(); closeFeed(); } return true; }
    if (k === 'c') { takePhoto(); return true; }
    if (k === 'x') { openFeed(); return true; }
    return false;
  }
  /** Host hooks: walk, camera, toast, audio, objectives, gain(text, kind), save(k, v), saveInv(), cashEl, buzzEl, saved { cash, posts, hits, drinks, visited, placesOpen }. */
  function bind(h) {
    Object.assign(H, h);
    const sv = h.saved || {};
    S.cash = +sv.cash || 0; S.hits = +sv.hits || 0; S.drinks = +sv.drinks || 0;
    S.posts = Array.isArray(sv.posts) ? sv.posts.filter((p) => p && p.img).map((p) => ({ ...p, shown: p.likes })) : [];
    S.visited = new Set(Array.isArray(sv.visited) ? sv.visited : []);
    $('#examBody')?.addEventListener('click', examClick); $('#examClose')?.addEventListener('click', closeExam); $('#feedClose')?.addEventListener('click', closeFeed);
    $('#wPhotoBtn')?.addEventListener('click', takePhoto); $('#wFeedBtn')?.addEventListener('click', () => (S.feedOpen ? closeFeed() : openFeed()));
    refreshHud();
  }
  return { objectives: OBJ, label, interact, update, afterRender, onKey, bind, takePhoto, openFeed, closeFeed, openExam, closeExam, addCash, money, fmt, get cash() { return S.cash; }, state: S, spots: SPOTS, visits: VISITS, critical: CRITICAL, places: { desk: FD, store: ST }, traffic };
}
