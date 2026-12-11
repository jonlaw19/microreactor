// missions.js: the reason to go places. Ten missions, each a short list of sub-tasks that tick off as you do them,
// a cash bounty when the list is complete, and one waypoint at a time: a beacon in the world, a pin on the compass
// and the map. Missions reuse the objective and place ids the rest of the site already tracks, so nothing is
// counted twice. The module also runs the plant payroll: while the plant makes power, the operator gets paid.
import * as THREE from 'three';

const PLANT_RATE = 25000; // what the plant earns per second at full electric output. Yours only once you own it.
const SALARY = 1000, YEAR = 365 * 120; // until then you draw a salary, and only while the reactor you ran is making power: $1,000 a game year. A game day is two minutes.
const $ = (s) => document.querySelector(s);

export function createMissions(ctx) {
  const { scene, objectives, quests, secrets, sim, walk, save, saved, toast, audio, money, fmt, analytics, POND, store } = ctx;
  const S = { claimed: new Set(), steps: new Set(), pinned: null, open: !(window.innerWidth < 720), pay: 0, payT: 0, saveT: 0, dirty: true, active: null, step: null, paidIntro: false, owner: false, payOn: ctx.payroll !== false };
  const H = {};
  const stock = () => secrets.state.stock;
  const visited = () => quests.state.visited;
  const VISITS = quests.visits;
  const SP = store?.places || {};
  const nearestUnvisited = () => { const p = walk.state.pos; let best = null, bd = 1e9; for (const v of VISITS) { if (visited().has(v.id) || !v.at) continue; const d = Math.hypot(v.at[0] - p.x, v.at[2] - p.z) + (v.hidden ? 400 : 0); if (d < bd) { bd = d; best = v; } } return best ? { at: best.at, name: best.hidden ? 'A hidden place' : best.name } : null; };

  const MISSIONS = [
    { id: 'startup', name: 'Start the reactor', reward: 600000, blurb: 'Badge, code, console. Then trip it, and bring it back.', steps: [
      { obj: 'badge', name: 'Take a visitor badge at the gatehouse', at: [65.5, 1.2, 12.2] }, // the badge tray on the counter
      { obj: 'code', name: 'Open the reactor hall keypad', at: [3.0, 1.2, 6.9], hint: 'The keypad is on the hall door, south side. The hint is on the gatehouse notice board, and the keypad has a Reveal button.' }, // just outside the hall door at (3, 6.3)
      { obj: 'hall', name: 'Step into the reactor hall', at: [3, 1, 2] },
      { obj: 'console', name: 'Run the plant from the operator console', at: [38.5, 1.2, 9.4] },
      { obj: 'scram', name: 'Trip the reactor with the red button', at: [40.8, 1.2, 9.4] },
      { test: () => objectives.has('scram') && !sim.scram && sim.gen && sim.P > 0.9, name: 'Bring it back to full power', at: [38.5, 1.2, 9.4], hint: 'Reset on the console, then open the drums.' },
    ] },
    { id: 'fuel', name: 'Make reactor fuel', reward: 1000000, blurb: 'From a hole in the ground to a fuel assembly in the core.', steps: [
      { obj: 'mine', name: 'Find Claim No. 92', at: [196, 1.5, 152], hint: 'East, past the highway and the mill.' },
      { obj: 'pick', name: 'Mine uranium ore with the pickaxe', at: () => (walk.has?.('pickaxe') ? [199, 1.5, 153.6] : [192.3, 1.2, 158.8]), hint: 'The pickaxe hangs in the tool shed by the portal. The first ore faces glow in the drift.' }, // the shed first, then the nearest face
      { obj: 'mill', name: 'Mill three ore into yellowcake', at: [182, 1.2, 151.5], prog: () => `${Math.min(3, stock().ore)} / 3 ore` },
      { obj: 'enrich', name: 'Feed the cascade and wait for HALEU', at: [3, 1.2, -217], hint: 'The enrichment hall is far south of the plant.' },
      { obj: 'fab', name: 'Build a fuel assembly at the bench', at: [-30.3, 1.2, -210] },
      { obj: 'fuelchain', name: 'Load it through the silo port', at: [2, 7, 1.9], hint: 'Up the stair tower to the silo top.' },
    ] },
    { id: 'sell', name: 'Sell uranium', reward: 500000, blurb: 'Kestrel Reactor Co. pays cash for anything from the chain.', steps: [
      { visit: 'desk', name: 'Find the fuel desk at Kestrel Reactor Co.', at: [246.5, 1.4, 31], hint: 'In the industrial park, east of the highway.' },
      { obj: 'sell', name: 'Sell your product at the desk', at: [246.5, 1.4, 31], hint: 'Ore pays $1,000. A fuel assembly pays $2,000,000.' },
    ] },
    { id: 'town', name: 'Night out in town', reward: 150000, blurb: 'The mart sells energy drinks to certificate holders only.', steps: [
      { visit: 'store', name: 'Find the Half-Life Mart', at: [165.2, 1.2, -116.1] }, // the front door
      { obj: 'exam', name: 'Pass the nuclear history exam', at: [172.6, 1.2, -113.5], hint: 'The kiosk by the snack shelf. Read the wall first.' },
      { obj: 'drink', name: 'Buy an energy drink', at: [169.2, 1.2, -119.2] },
    ] },
    { id: 'air', name: 'Take to the air', reward: 400000, blurb: 'Drive, fly, jump.', steps: [
      { obj: 'drive', name: 'Drive the pickup', at: [53.5, 1, 14.6] },
      { obj: 'fly', name: 'Fly the aircraft', at: [62, 1, 48], hint: 'The airfield is north of the road.' },
      { obj: 'bail', name: 'Bail out with the parachute', hint: 'Press E in the air.' },
      { obj: 'roofdrop', name: 'Land on the data hall roof', at: [20, 10, -55] },
    ] },
    { id: 'viral', name: 'Go viral on Y', reward: 750000, blurb: 'Y pays ad money per like. Big shots pay big.', steps: [
      { test: () => quests.state.posts.length > 0, name: 'Post a photo on Y', hint: 'Press C to shoot, then post.' },
      { test: () => quests.state.posts.some((p) => p.id === 'bunker'), name: 'Photograph the old pool reactor', at: [-224, 0.9, 25] },
      { obj: 'viral', name: 'Go viral', hint: 'The canopy, the vault and the deep stope all post well.' },
    ] },
    { id: 'deep', name: 'Into the deep', reward: 500000, blurb: 'The claim goes further down than it looks.', steps: [
      { obj: 'cartride', name: 'Ride the ore cart into the mine', at: [189, 1, 152] },
      { obj: 'deep', name: 'Reach the deep stope', at: [224, -6.5, 188], hint: 'The ladder shaft is in the corner of the ore chamber.' },
      { visit: 'summit', name: 'Climb to the claim summit', at: [214, 9.5, 152] },
    ] },
    { id: 'secrets', name: 'Cold War secrets', reward: 600000, blurb: 'An old pool reactor in a hill, and a vault behind it.', steps: [
      { obj: 'bunker', name: 'Find the old pool reactor in the bunker', at: [-224, 0.9, 25], hint: 'Far west, past the wind farm.' },
      { obj: 'vault', name: 'Open the vault and take the sample', at: [-219, 1, 33], hint: 'The vault code is in the logbook.' },
    ] },
    { id: 'explore', name: 'See it all', reward: 500000, blurb: 'Every place on the list, and a few things nobody asked you to do.', steps: [
      { test: () => VISITS.every((v) => visited().has(v.id)), name: 'Visit every place on the map', at: nearestUnvisited, prog: () => `${VISITS.filter((v) => visited().has(v.id)).length} / ${VISITS.length}` },
      { obj: 'roof', name: 'Climb a ladder onto a roof', at: [-7.4, 1.2, 3.5], hint: 'The roof ladder is on the west wall of the reactor hall.' }, // the foot of the hall roof ladder
      { obj: 'swim', name: 'Swim in the pond', at: [POND.x, 0, POND.z] },
      { obj: 'fence', name: 'Climb a fence', at: [40, 1, 20], hint: 'Walk up to it and press Space.' },
      { obj: 'lookboth', name: 'Cross the highway on foot', at: [150, 1, -10], hint: 'Look both ways.' },
    ] },
    { id: 'own', name: 'Own the plant', reward: 0, blurb: 'The big store sells everything, up to the plant itself.', steps: [
      { obj: 'shop', name: 'Find the Critical Mass store', at: SP.front || [162, 1.2, -131], hint: 'Next to the Half-Life Mart.' },
      { obj: 'outfit', name: 'Buy an outfit', at: SP.kiosk },
      { obj: 'car', name: 'Buy a car', at: SP.kiosk },
      { obj: 'house', name: 'Buy The Ridge', at: SP.kiosk, hint: '$40,000,000. The walled estate on the rise behind town. The gate opens for the deed holder.' },
      { obj: 'rights', name: 'Buy the reactor rights', at: SP.kiosk, hint: '$100,000,000. Bounties, fuel sales and ad money all count. Ore grows back every three minutes.' },
    ] },
  ];

  // ---------------------------------------------------------------- state
  function stepDone(m, i) {
    const key = m.id + '.' + i; if (S.steps.has(key)) return true;
    const st = m.steps[i]; let ok = false;
    if (st.obj) ok = objectives.has(st.obj); else if (st.visit) ok = visited().has(st.visit); else if (st.test) { try { ok = !!st.test(); } catch (e) { ok = false; } }
    if (ok) { S.steps.add(key); save?.('msteps', [...S.steps]); S.dirty = true; }
    return ok;
  }
  const missionDone = (m) => m.steps.every((_, i) => stepDone(m, i));
  const progress = (m) => m.steps.filter((_, i) => S.steps.has(m.id + '.' + i)).length;
  function pick() {
    // the pinned mission if it still has work, else the first mission with work left
    let m = S.pinned ? MISSIONS.find((x) => x.id === S.pinned) : null;
    if (!m || missionDone(m)) m = MISSIONS.find((x) => !missionDone(x)) || null;
    const i = m ? m.steps.findIndex((_, k) => !stepDone(m, k)) : -1;
    const changed = m !== S.active || i !== S.stepIdx; S.active = m; S.stepIdx = i; S.step = m && i >= 0 ? m.steps[i] : null;
    if (changed) S.dirty = true;
  }
  function stepAt(st) { if (!st) return null; const a = typeof st.at === 'function' ? st.at() : st.at; if (!a) return null; return Array.isArray(a) ? { at: a, name: st.name } : a; }

  // ---------------------------------------------------------------- the beacon in the world
  const beacon = new THREE.Group(); beacon.visible = false; scene.add(beacon);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffd040, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.5, 60, 10, 1, true), beamMat); beam.position.y = 30; beacon.add(beam);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42), new THREE.MeshBasicMaterial({ color: 0xffd040, transparent: true, opacity: 0.95 })); gem.position.y = 2.4; beacon.add(gem);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.05, 40), new THREE.MeshBasicMaterial({ color: 0xffd040, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; beacon.add(ring);
  beacon.traverse((o) => { o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false; o.renderOrder = 3; });
  let wp = null; // { at, name }
  function placeBeacon() {
    const w = stepAt(S.step);
    const same = !!w === !!wp && w && wp && w.at[0] === wp.at[0] && w.at[2] === wp.at[2] && w.name === wp.name;
    wp = w;
    H.map?.setWaypoint(w ? { x: w.at[0], z: w.at[2], name: w.name } : null);
    beacon.visible = !!w;
    if (w) { beacon.position.set(w.at[0], w.at[1] - 1.0, w.at[2]); }
    return !same;
  }

  // ---------------------------------------------------------------- the panel
  function render() {
    const el = $('#wMissions'); if (!el) return; S.dirty = false;
    const done = MISSIONS.filter(missionDone).length;
    el.classList.toggle('collapsed', !S.open);
    const p = walk.state.pos;
    let html = `<button class="msHead" type="button"><span>Missions · ${done} / ${MISSIONS.length}</span><span class="msArrow">${S.open ? '–' : '+'}</span></button><ul class="msList">`;
    for (const m of MISSIONS) {
      const isDone = missionDone(m), act = m === S.active, n = progress(m);
      html += `<li class="ms${isDone ? ' done' : ''}${act ? ' active' : ''}" data-id="${m.id}"><button class="msRow" type="button"><span class="box"></span><span class="name">${m.name}</span><span class="rw">${isDone ? 'paid' : m.reward ? '$' + fmt(m.reward) : ''}</span><span class="k">${n}/${m.steps.length}</span></button>`;
      if (act && !isDone) {
        html += `<ul class="steps">`;
        m.steps.forEach((st, i) => {
          const d = S.steps.has(m.id + '.' + i), cur = i === S.stepIdx; const w = cur ? stepAt(st) : null;
          const dist = w ? Math.hypot(w.at[0] - p.x, w.at[2] - p.z) : 0;
          html += `<li class="${d ? 'done' : cur ? 'cur' : ''}"><span class="box"></span><span class="sname">${st.name}${!d && st.prog ? ` <em>${st.prog()}</em>` : ''}</span>${w && dist > 3 ? `<span class="dist">${dist >= 1000 ? (dist / 1000).toFixed(1) + ' km' : Math.round(dist) + ' m'}</span>` : ''}</li>`;
          if (cur && st.hint) html += `<li class="hint">${st.hint}</li>`;
        });
        html += `</ul>`;
      }
      html += `</li>`;
    }
    html += `</ul>`;
    el.innerHTML = html;
    el.querySelector('.msHead').addEventListener('click', () => { S.open = !S.open; save?.('msOpen', S.open); S.dirty = true; render(); });
    el.querySelectorAll('.msRow').forEach((b) => b.addEventListener('click', () => { const id = b.parentElement.dataset.id; S.pinned = S.pinned === id ? null : id; save?.('mpin', S.pinned); pick(); placeBeacon(); render(); audio?.click?.(); }));
  }
  function refreshDist() { const el = $('#wMissions .steps .cur .dist'); if (!el || !wp) return; const p = walk.state.pos, dist = Math.hypot(wp.at[0] - p.x, wp.at[2] - p.z); el.textContent = dist >= 1000 ? (dist / 1000).toFixed(1) + ' km' : Math.round(dist) + ' m'; }

  // ---------------------------------------------------------------- bounties and payroll
  function payout() {
    for (const m of MISSIONS) {
      if (S.claimed.has(m.id) || !missionDone(m)) continue;
      S.claimed.add(m.id); save?.('mclaimed', [...S.claimed]); S.dirty = true;
      if (m.reward) { quests.addCash(m.reward, 'mission bounty'); toast?.(`<b>Mission complete</b> · ${m.name} · ${money(m.reward)} paid`, true); }
      else toast?.(`<b>Mission complete</b> · ${m.name}`, true);
      audio?.chime?.(); analytics?.event('mission/' + m.id);
    }
  }
  function payroll(dt) {
    const el = $('#wPay'); if (!walk.active || !S.payOn) return;
    // the owner takes the plant's revenue, which follows the electric output; everyone else draws a salary
    const onShift = objectives.has('console') && sim.elec > 0.5; // you have run the plant, and it is making power
    const rate = S.owner ? Math.max(0, Math.min(1.1, sim.elec)) * PLANT_RATE : onShift ? SALARY / YEAR : 0;
    S.pay += rate * dt; S.payT += dt;
    S.saveT += dt; if (S.saveT > 10) { S.saveT = 0; save?.('cash', quests.cash); }
    if (S.payT > 0.5) {
      S.payT = 0; const n = Math.floor(S.pay); if (n > 0) { S.pay -= n; quests.addCash(n, '', { quiet: true }); }
      if (el) { el.textContent = S.owner ? (rate >= 100 ? `Plant · +${money(Math.round(rate))}/s` : (sim.scram ? 'Plant · tripped · $0/s' : 'Plant · offline · $0/s')) : onShift ? `Salary · ${money(SALARY)}/yr` : (objectives.has('console') ? 'Salary · $0 · plant is down' : 'Salary · $0 · run the reactor'); el.classList.toggle('off', S.owner && rate < 100); el.classList.toggle('salary', !S.owner); el.classList.remove('hidden'); }
    }
    if (!S.paidIntro && t > 25) { S.paidIntro = true; save?.('mpaid', true); toast?.(`<b>Payroll</b> · the plant pays its owner. Run the reactor and you draw ${money(SALARY)} a year. Fuel, bounties and the odd epic photo pay better.`, true); }
  }

  // ---------------------------------------------------------------- per frame
  let t = 0, pollT = 0, bob = 0;
  function update(dt) {
    t += dt; bob += dt;
    if (walk.active) {
      pollT += dt;
      if (pollT > 0.4) { pollT = 0; pick(); if (placeBeacon()) S.dirty = true; payout(); if (S.dirty) render(); else refreshDist(); }
      payroll(dt);
      if (beacon.visible) { gem.position.y = 2.4 + Math.sin(bob * 2.2) * 0.25; gem.rotation.y = bob * 1.4; const s = 1 + 0.25 * Math.sin(bob * 3.1); ring.scale.set(s, s, 1); beamMat.opacity = 0.12 + 0.06 * Math.sin(bob * 2.0); }
    } else if (beacon.visible) beacon.visible = false;
  }
  function dirty() { S.dirty = true; }
  function bind(h) {
    Object.assign(H, h);
    const sv = saved || {};
    S.claimed = new Set(Array.isArray(sv.mclaimed) ? sv.mclaimed : []); S.steps = new Set(Array.isArray(sv.msteps) ? sv.msteps : []);
    S.pinned = typeof sv.mpin === 'string' ? sv.mpin : null; if (sv.msOpen !== undefined) S.open = !!sv.msOpen; S.paidIntro = !!sv.mpaid; S.owner = !!sv.owner;
    pick(); placeBeacon(); render();
  }
  return { list: MISSIONS, state: S, update, render, dirty, bind, setOwner(v) { S.owner = !!v; S.payT = 1; }, get active() { return S.active; }, get step() { return S.step; }, get waypoint() { return wp; }, PLANT_RATE, SALARY, beacon };
}
