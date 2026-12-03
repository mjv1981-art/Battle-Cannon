export const WORLD = { width: 1600, height: 810, step: 2 };
export const FRAME = 1 / 120;
export const MIN_MOVE_FUEL = .1;
const { width, height, step } = WORLD;
const hullClearance = 40;
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const VEHICLES = {
  tank: { name: 'Battle Tank', hp: 145, movement: 184, speed: 103, mass: 1, standard: 'direct', special: 'crater', detail: 'Balanced armor and accurate single shots.' },
  rockets: { name: 'Rocket Carrier', hp: 126, movement: 212, speed: 122, mass: .82, standard: 'ripple', special: 'rockets', detail: 'Fast tracks and a tight rocket spread. Light armor.' },
  siege: { name: 'Siege Tank', hp: 165, movement: 154, speed: 83, mass: 1.35, standard: 'heavy', special: 'push', detail: 'Thick armor and bigger ground cuts. Slow tracks.' }
};
export const WEAPONS = {
  direct: { name: 'Direct Shell', help: 'Reliable damage from a clean hit.', damage: 39, radius: 42, cut: 19, impulse: 32, color: '#ffdd92' },
  ripple: { name: 'Light Rockets', help: 'Two light rockets in a tight grouping.', damage: 22, radius: 35, cut: 13, impulse: 22, count: 2, color: '#ffad69' },
  heavy: { name: 'Siege Shell', help: 'A broad impact that removes more ground.', damage: 36, radius: 52, cut: 32, impulse: 39, color: '#ffce76' },
  crater: { name: 'Crater Shell', help: 'Cuts a wide crater in soft ground.', damage: 43, radius: 78, cut: 79, impulse: 57, color: '#ffc070' },
  push: { name: 'Push Shell', help: 'Shifts vehicles and leaves a shallow scar.', damage: 28, radius: 91, cut: 14, impulse: 168, color: '#9fe8ff' },
  rockets: { name: 'Rocket Volley', help: 'Three rockets cover a wide area.', damage: 24, radius: 38, cut: 22, impulse: 27, count: 3, color: '#ff9e67' },
  gel: { name: 'Fire Gel', help: 'Burns vehicles that finish their turn in the patch.', damage: 20, radius: 55, cut: 14, impulse: 24, color: '#ff824e' },
  orbit: { name: 'Orbital Strike', help: 'Mark a zone. It lands after the opponent’s turn.', damage: 56, radius: 99, cut: 87, impulse: 99, color: '#ffd7fa', target: true },
  armor: { name: 'Armor Kit', help: 'Absorbs part of the next hit. Ends your turn.', defense: true },
  shelter: { name: 'Shelter', help: 'Blocks low shots. Ends your turn.', defense: true }
};
export const SUPPLIES = { ...WEAPONS, repair: { name: 'Field Repair', color: '#a2eed3' } };
const fieldHazards = {
  ridge: { key:'drone', name:'Drone strike', color:'#ffad73', radius:61, damage:22, cut:22, impulse:44 },
  supply:{ key:'cargo', name:'Falling cargo', color:'#ffd17a', radius:53, damage:20, cut:27, impulse:52 },
  rain:  { key:'lightning', name:'Lightning strike', color:'#afeaff', radius:66, damage:18, cut:10, impulse:24 },
  signal:{ key:'debris', name:'Relay debris', color:'#e3adff', radius:58, damage:22, cut:32, impulse:47 },
  moon:  { key:'meteor', name:'Meteor fragment', color:'#baf494', radius:69, damage:24, cut:42, impulse:59 }
};
export const MAPS = [
  { id: 'ridge', name: 'Ridge Duel', region: 'EARTH / ALPINE BORDER', lesson: 'Read the wind, put a shell over the ridge, or cut away the enemy’s footing.', wind: 16, gravity: 375, points: [530, 510, 520, 590, 632, 614, 564, 537, 560, 612, 602, 552, 530, 550, 558], rock: [[665, 925],[1280,1360]], drops: [[510,'crater',2],[1080,'repair',4],[750,'push',6],[1184,'crater',10]] },
  { id: 'supply', name: 'Supply Run', region: 'EARTH / FRONTIER BASIN', lesson: 'Leave high ground for fresh rockets and cover. A supply run takes several turns.', wind: 20, gravity: 375, points: [548, 523, 549, 622, 660, 638, 605, 560, 548, 553, 605, 582, 540, 536, 559], rock: [[765,975],[1170,1240]], drops: [[490,'rockets',0],[1110,'armor',2],[820,'shelter',4],[1225,'repair',6],[510,'rockets',8],[1040,'crater',10]] },
  { id: 'rain', name: 'Rain Cut', region: 'EARTH / NORTH RANGE', lesson: 'Wet dirt slips. Knock a vehicle off its footing or steer it toward the marked drop.', wind: 27, rain: true, gravity: 375, hazard: [1490,1600], points: [544, 514, 551, 606, 650, 627, 567, 521, 557, 609, 623, 551, 522, 544, 735], rock: [[720,945],[1240,1310]], drops: [[500,'push',0],[1065,'gel',2],[808,'armor',4],[1195,'repair',7],[557,'gel',9]] },
  { id: 'signal', name: 'Orbital Signal', region: 'EARTH / SIGNAL RANGE', lesson: 'Recover the uplink, mark a target zone, and watch for the enemy’s escape route.', wind: 20, gravity: 375, points: [510, 523, 556, 575, 631, 605, 570, 538, 555, 614, 640, 587, 526, 520, 550], rock: [[745,960],[1265,1445]], drops: [[540,'orbit',0],[1120,'orbit',0],[765,'gel',3],[977,'shelter',5],[470,'repair',8]] },
  { id: 'moon', name: 'Far Side', region: 'SELENE / LOW GRAVITY', lesson: 'Lower gravity carries shells farther and keeps displaced vehicles airborne longer.', wind: 0, gravity: 210, moon: true, hazard: [1490,1600], points: [532, 507, 545, 600, 615, 580, 565, 594, 630, 576, 548, 552, 531, 518, 732], rock: [[350,445],[850,1000],[1235,1380]], drops: [[485,'rockets',0],[1110,'orbit',2],[760,'gel',4],[1200,'repair',6]] }
];

export function createMatch(map, playerClass, enemyClass, seed) {
  const tanks = [playerClass, enemyClass].map((kind, i) => ({
    kind, x: i ? 1370 : 158, y: 0, vx: 0, vy: 0, hp: VEHICLES[kind].hp,
    angle: 31, power: 77, face: i ? -1 : 1, moving: false, recoil: 0, armor: false,
    stock: { [VEHICLES[kind].special]: 1 }, dead: false
  }));
  const terrain = Float32Array.from({ length: width / step + 1 }, (_, i) => {
    const t = i / (width / step) * (map.points.length - 1);
    const a = Math.min(Math.floor(t), map.points.length - 2);
    const p = t - a;
    const smooth = p * p * (3 - 2 * p);
    return map.points[a] * (1 - smooth) + map.points[a + 1] * smooth;
  });
  const state = { map, tanks, terrain, originalTerrain: terrain.slice(), terrainVersion: 0,
    active: 0, turn: 0, wind: 0, selected: VEHICLES[playerClass].standard,
    phase: 'aim', movement: 0, seed, events: [], crates: [], usedDrops: new Set(),
    barriers: [], fires: [], alerts: [], projectiles: [], pending: [], elapsed: 0,
    settle: 0, result: null, aimTarget: 1050,
    fieldHazard: null, hazardSeed: seed ^ 0x9e3779b9, nextHazardTurn: 2 + (seed >>> 30) % 2
  };
  tanks.forEach(tank => { tank.y = ground(state, tank.x) - 4; });
  beginTurn(state);
  return state;
}

export function ground(state, x) {
  const sx = clamp(x / step, 0, state.terrain.length - 1);
  const i = Math.floor(sx);
  return state.terrain[i] + ((state.terrain[i + 1] ?? state.terrain[i]) - state.terrain[i]) * (sx - i);
}
export const tilt = (state, x) => (ground(state, x + 13) - ground(state, x - 13)) / 26;
export const rock = (map, x) => map.rock.some(([a, b]) => x >= a && x <= b);
const lethal = (state, x) => state.map.hazard && x >= state.map.hazard[0] && ground(state, x) > 620;
const grip = (state, x) => state.map.rain && !rock(state.map, x) ? .63 : 1;
function rand(state) {
  state.seed = (Math.imul(state.seed, 1664525) + 1013904223) >>> 0;
  return state.seed / 4294967296;
}
const emit = (state, type, data = {}) => state.events.push({ type, ...data });

function hazardRandom(state) {
  state.hazardSeed = (Math.imul(state.hazardSeed, 1664525) + 1013904223) >>> 0;
  return state.hazardSeed / 4294967296;
}

function escapeRoute(state, tank, x, radius) {
  const other = state.tanks[1 - state.active];
  for (const direction of (tank.x < x ? [-1,1] : [1,-1])) {
    const target = x + direction * (radius + 20);
    if (target < 22 || target > width - 22) continue;
    let budget = state.movement;
    let position = tank.x;
    while (budget > 0 && (target - position) * direction > 0) {
      const distance = Math.min(5,Math.abs(target - position));
      const next = position + direction * distance;
      if (lethal(state,next) || Math.abs(other.x-next) < hullClearance ||
          state.barriers.some(barrier => Math.abs(barrier.x-next) < 19)) break;
      const slope = tilt(state,position)*direction;
      budget -= distance * (1 + Math.max(0,-slope) * (1.45 - grip(state,position)));
      position = next;
    }
    if (budget >= 0 && position === target) return target;
  }
  return null;
}

function warnFieldHazard(state) {
  const spec = fieldHazards[state.map.id];
  if (!spec || state.fieldHazard || state.turn < state.nextHazardTurn || state.alerts.length) return;
  const tank = state.tanks[state.active];
  const x = Math.round(clamp(tank.x+(hazardRandom(state)-.5)*94,spec.radius+24,width-spec.radius-24));
  if (Math.abs(tank.x-x) > spec.radius-6 || escapeRoute(state,tank,x,spec.radius) === null) return;
  const duration = spec.key === 'lightning' ? .50 : .72;
  const originX = x+(hazardRandom(state)-.5)*310;
  state.fieldHazard = { ...spec, x, originX, duration, remaining:duration, turn:state.turn, stage:'warning' };
  state.nextHazardTurn = state.turn + 3 + Math.floor(hazardRandom(state)*3);
  emit(state,'hazard-warning',{ ...state.fieldHazard, y:ground(state,x) });
}

function beginTurn(state) {
  const tank = state.tanks[state.active];
  state.wind = Math.round((rand(state) * 2 - 1) * state.map.wind);
  state.movement = VEHICLES[tank.kind].movement;
  state.selected = VEHICLES[tank.kind].standard;
  state.phase = 'aim';
  state.aimTarget = Math.round(state.tanks[1 - state.active].x);
  state.map.drops.forEach(([x, kind, turn], i) => {
    if (turn > state.turn || state.usedDrops.has(i) || state.crates.some(crate => Math.abs(crate.x - x) < 32)) return;
    state.usedDrops.add(i);
    state.crates.push({ x, kind });
    emit(state, 'supply', { x, kind });
  });
  warnFieldHazard(state);
  emit(state, 'turn', { side: state.active });
}
export function inventory(tank) {
  const standard = VEHICLES[tank.kind].standard;
  return [standard, ...Object.keys(tank.stock).filter(key => key !== standard && tank.stock[key] > 0)];
}
function collect(state, tank) {
  state.crates = state.crates.filter(crate => {
    if (Math.abs(crate.x - tank.x) > 25 || Math.abs(tank.y - ground(state, tank.x)) > 18) return true;
    if (crate.kind === 'repair') tank.hp = Math.min(VEHICLES[tank.kind].hp, tank.hp + 32);
    else tank.stock[crate.kind] = (tank.stock[crate.kind] ?? 0) + (['crater','push','gel'].includes(crate.kind) ? 2 : 1);
    emit(state, 'pickup', { x: tank.x, y: tank.y, kind: crate.kind, side: state.active });
    return false;
  });
}
export function move(state, direction, dt) {
  if (state.phase !== 'aim' || !direction || state.movement < MIN_MOVE_FUEL) return false;
  const tank = state.tanks[state.active];
  const opponent = state.tanks[1 - state.active];
  const traction = grip(state, tank.x);
  const slope = tilt(state, tank.x) * direction;
  const pace = VEHICLES[tank.kind].speed * clamp(1 + slope * .65, .43, 1.24) * (.8 + traction * .2);
  const cost = 1 + Math.max(0, -slope) * (1.45 - traction);
  const gapAhead = (opponent.x - tank.x) * direction;
  const clearance = gapAhead > 0 ? Math.max(0, gapAhead - hullClearance) : Infinity;
  const distance = Math.min(state.movement / cost, pace * dt, clearance);
  const destination = clamp(tank.x + direction * distance, 22, width - 22);
  const barrier = state.barriers.find(b => Math.abs(b.x - destination) < 19);
  if (destination === tank.x || barrier) return false;
  state.movement = Math.max(0, state.movement - Math.abs(destination - tank.x) * cost);
  tank.x = destination;
  tank.y = ground(state, destination) - 4;
  tank.moving = true;
  collect(state, tank);
  if (lethal(state, tank.x)) {
    tank.hp = 0;
    state.phase = 'resolving';
  }
  return true;
}
export function muzzle(tank, angle = tank.angle, face = tank.face) {
  const r = angle * Math.PI / 180;
  return { x: tank.x + face * Math.cos(r) * 31, y: tank.y - 16 - Math.sin(r) * 31 };
}
function launch(state, tank, key, angle, power, spread = 0) {
  const r = (angle + spread) * Math.PI / 180;
  const speed = 165 + power * 6.85;
  return { ...muzzle(tank, angle + spread), vx: tank.face * Math.cos(r) * speed,
    vy: -Math.sin(r) * speed, wind: state.wind, age: 0, key, trail: [] };
}
function advanceProjectile(state, shot, dt) {
  shot.vx += shot.wind * dt;
  shot.vy += state.map.gravity * dt;
  shot.x += shot.vx * dt;
  shot.y += shot.vy * dt;
  shot.age += dt;
}
function collision(state, shot) {
  if (shot.x < 0 || shot.x > width || shot.y > height + 25 || shot.age > 9) return { outside: true };
  const barrier = state.barriers.find(b => Math.abs(b.x - shot.x) < 9 && shot.y >= b.y - 53 && shot.y < b.y);
  if (barrier) return { barrier };
  const hit = state.tanks.find(t => !t.dead && Math.abs(t.x - shot.x) <= 20 && shot.y <= t.y + 2 && shot.y >= t.y - 31);
  if (hit) return { hit };
  if (shot.y >= ground(state, shot.x)) return {};
  return null;
}
export function preview(state, tank) {
  const shot = launch(state, tank, state.selected, tank.angle, tank.power);
  const points = [];
  for (let i = 0; i < 60; ++i) {
    advanceProjectile(state, shot, FRAME);
    if (collision(state, shot)) break;
    if (i % 5 === 0) points.push([shot.x, shot.y]);
  }
  return points;
}
function cutGround(state, x, radius, depth) {
  const start = Math.max(0, Math.ceil((x - radius) / step));
  const end = Math.min(state.terrain.length - 1, Math.floor((x + radius) / step));
  for (let i = start; i <= end; i++) {
    const norm = Math.abs(i * step - x) / radius;
    const reduction = rock(state.map, i * step) ? .33 : 1;
    state.terrain[i] = Math.min(height - 27, state.terrain[i] + (1 - norm * norm) ** 2 * reduction * depth);
  }
  state.terrainVersion++;
}
function terrainBlast(state, x, y, key, hit, blocker) {
  const spec = WEAPONS[key];
  const surface = rock(state.map, x) ? 'rock' : 'dirt';
  if (blocker) state.barriers = state.barriers.filter(b => b !== blocker);
  if (!blocker && y + 52 >= ground(state, x)) cutGround(state, x, spec.radius, spec.cut);
  if (key === 'gel') state.fires.push({ x, radius: spec.radius, expires: state.turn + (state.map.rain ? 3 : 5) });
  for (const tank of state.tanks) {
    if (tank.dead) continue;
    const distance = Math.hypot(x - tank.x, y - (tank.y - 14));
    if (tank !== hit && (blocker || distance > spec.radius)) continue;
    let damage = tank === hit ? spec.damage : Math.max(4, Math.round(spec.damage * .57 * (1 - distance / spec.radius)));
    if (tank.armor) {
      damage = Math.ceil(damage * .43);
      tank.armor = false;
      emit(state, 'armor', { x: tank.x, y: tank.y });
    }
    tank.hp = Math.max(0, tank.hp - damage);
    tank.vx += (Math.sign(tank.x - x) || tank.face) * spec.impulse / VEHICLES[tank.kind].mass * Math.max(.35, 1 - distance / spec.radius);
    tank.vy -= spec.impulse * .32;
    emit(state, 'damage', { x: tank.x, y: tank.y - 36, damage });
  }
  emit(state, 'impact', { x, y, key, surface });
  state.settle = Math.max(state.settle, .55);
}

function impactFieldHazard(state, hazard) {
  const { key,name,color,x,radius,cut,impulse } = hazard;
  const y = ground(state,x);
  cutGround(state,x,radius,cut);
  let totalDamage = 0;
  for (const tank of state.tanks) {
    const offset = tank.x-x;
    if (tank.dead || Math.abs(offset) > radius) continue;
    const strength = 1-Math.abs(offset)/radius;
    let damage = Math.round(hazard.damage*(.35+.65*strength));
    if (tank.armor) {
      damage = Math.ceil(damage*.43);
      tank.armor = false;
      emit(state,'armor',{ x:tank.x,y:tank.y });
    }
    tank.hp = Math.max(0,tank.hp-damage);
    tank.vx += (Math.sign(offset) || tank.face)*impulse*strength/VEHICLES[tank.kind].mass;
    tank.vy -= impulse*.28;
    totalDamage += damage;
    emit(state,'damage',{ x:tank.x,y:tank.y-36,damage });
  }
  emit(state,'hazard-impact',{ key,name,color,x,y,radius,surface:rock(state.map,x)?'rock':'dirt',damage:totalDamage });
  state.settle = .58;
}

export function act(state, key = state.selected) {
  if (state.phase !== 'aim') return false;
  const tank = state.tanks[state.active];
  if (!inventory(tank).includes(key)) return false;
  const spec = WEAPONS[key];
  if (key === 'armor' && tank.armor) return false;
  if (key === 'shelter' && state.barriers.some(b => Math.abs(b.x - (tank.x + tank.face * 57)) < 29)) return false;
  if (key !== VEHICLES[tank.kind].standard) --tank.stock[key];
  state.phase = 'resolving';
  state.settle = .5;
  if (key === 'armor') {
    tank.armor = true;
    emit(state, 'deploy', { key, x: tank.x, y: tank.y });
  } else if (key === 'shelter') {
    const x = clamp(tank.x + tank.face * 57, 36, width - 36);
    state.barriers.push({ x, y: ground(state, x), expires: state.turn + 4 });
    emit(state, 'deploy', { key, x, y: ground(state, x) });
  } else if (key === 'orbit') {
    state.alerts.push({ x: state.aimTarget, lands: state.turn + 1 });
    emit(state, 'target', { x: state.aimTarget, y: ground(state, state.aimTarget) });
  } else {
    const count = spec.count ?? 1;
    for (let i = 0; i < count; i++) {
      const s = tank.kind === 'rockets' ? 1.35 : 2.7;
      const spread = (i - (count - 1) / 2) * s;
      state.pending.push({ shot: launch(state, tank, key, tank.angle, tank.power + i * .25, spread), delay: i * .11, side: state.active });
    }
  }
  return true;
}
function destroy(state, tank) {
  tank.dead = true;
  cutGround(state, tank.x, 103, 89);
  emit(state, 'destroy', { x: tank.x, y: tank.y - 18, side: state.tanks.indexOf(tank) });
  state.settle = Math.max(state.settle, 1.55);
  for (const other of state.tanks) {
    if (other === tank || other.dead || Math.abs(other.x - tank.x) > 85) continue;
    other.hp = Math.max(0, other.hp - 24);
    other.vx += Math.sign(other.x - tank.x) * 84;
    other.vy -= 37;
  }
}
function settleVehicles(state, dt) {
  for (const tank of state.tanks) {
    if (tank.dead) continue;
    const floor = ground(state, tank.x) - 4;
    if (tank.y < floor || tank.vy < 0) {
      tank.vy += state.map.gravity * dt;
      tank.y += tank.vy * dt;
    }
    if (tank.y >= floor && tank.vy >= 0) {
      tank.y = floor;
      tank.vy = 0;
      const slope = tilt(state, tank.x);
      const traction = grip(state, tank.x);
      if (Math.abs(slope) > .36 * traction) tank.vx += slope * 110 * dt;
      tank.vx *= Math.max(0, 1 - 4.65 * traction * dt);
    }
    tank.x = clamp(tank.x + tank.vx * dt, 22, width - 22);
    if (lethal(state, tank.x) && tank.y > 613) tank.hp = 0;
    if (tank.hp <= 0) destroy(state, tank);
  }
  state.barriers = state.barriers.filter(b => ground(state, b.x) - b.y < 35 && b.expires > state.turn);
}

export function tick(state, dt) {
  state.elapsed += dt;
  state.tanks.forEach(tank => { tank.recoil = Math.max(0, tank.recoil - dt * 18); });
  if (state.phase !== 'resolving') return;
  for (const entry of state.pending) {
    entry.delay -= dt;
    if (entry.delay > 0) continue;
    state.projectiles.push(entry.shot);
    state.tanks[entry.side].recoil = 7;
    emit(state, 'shot', { x: entry.shot.x, y: entry.shot.y, vx: entry.shot.vx, vy: entry.shot.vy, key: entry.shot.key });
  }
  state.pending = state.pending.filter(p => p.delay > 0);
  state.projectiles = state.projectiles.filter(shot => {
    advanceProjectile(state, shot, dt);
    if (shot.age * 120 % 4 < 1.01) {
      shot.trail.push([shot.x, shot.y]);
      if (shot.trail.length > 43) shot.trail.shift();
    }
    const result = collision(state, shot);
    if (!result) return true;
    emit(state, 'trail', { points: [...shot.trail, [shot.x, shot.y]], key: shot.key });
    if (!result.outside) terrainBlast(state, shot.x, shot.y, shot.key, result.hit, result.barrier);
    return false;
  });
  settleVehicles(state, dt);
  if (state.pending.length || state.projectiles.length) return;
  state.settle -= dt;
  if (state.settle > 0) return;
  if (state.tanks.some(tank => !tank.dead && tank.y < ground(state, tank.x) - 6)) return;
  const mover = state.tanks[state.active];
  if (!mover.dead && state.fires.some(f => f.expires > state.turn && Math.abs(f.x - mover.x) < f.radius) && state.fireApplied !== state.turn) {
    state.fireApplied = state.turn;
    mover.hp = Math.max(0, mover.hp - 17);
    emit(state, 'damage', { x: mover.x, y: mover.y - 36, damage: 17 });
    state.settle = .3;
    return;
  }
  const alert = state.alerts.find(a => a.lands <= state.turn);
  if (alert) {
    state.alerts = state.alerts.filter(a => a !== alert);
    if (!state.tanks.every(tank => tank.dead)) {
      const y = ground(state, alert.x);
      emit(state, 'orbital', { x: alert.x, y });
      terrainBlast(state, alert.x, y, 'orbit');
      state.settle = .9;
      return;
    }
  }
  if (state.tanks.some(tank => tank.dead)) {
    state.fieldHazard = null;
    state.phase = 'ended';
    state.result = state.tanks.every(tank => tank.dead) ? 'draw' : state.tanks[1].dead ? 'win' : 'loss';
    emit(state, 'result', { result: state.result });
    return;
  }
  const hazard = state.fieldHazard;
  if (hazard) {
    hazard.stage = 'falling';
    hazard.remaining = Math.max(0,hazard.remaining-dt);
    if (hazard.remaining === 0) {
      state.fieldHazard = null;
      impactFieldHazard(state,hazard);
    }
    return;
  }
  ++state.turn;
  state.fires = state.fires.filter(f => f.expires > state.turn);
  state.active = 1 - state.active;
  beginTurn(state);
}

export function computerPlan(state) {
  const cpu = state.tanks[1];
  const player = state.tanks[0];
  const threat = state.alerts.find(a => a.lands === state.turn && Math.abs(a.x - cpu.x) < 112);
  if (threat) return clamp(cpu.x + (cpu.x < threat.x || cpu.x > 1350 ? -155 : 155), 95, 1450);
  const hazard = state.fieldHazard;
  if (hazard && Math.abs(cpu.x-hazard.x) <= hazard.radius) {
    return escapeRoute(state,cpu,hazard.x,hazard.radius) ?? cpu.x;
  }
  const useful = state.crates.filter(c => c.kind !== 'repair' || VEHICLES[cpu.kind].hp - cpu.hp >= 16);
  const nearest = useful.sort((a, b) => Math.abs(a.x - cpu.x) - Math.abs(b.x - cpu.x))[0];
  if (nearest && Math.abs(nearest.x - cpu.x) < state.movement + 18) return nearest.x;
  if (state.turn % 6 !== 1) return cpu.x;
  const crate = nearest && Math.abs(nearest.x - cpu.x) < 400 ? nearest : null;
  return crate?.x ?? clamp(cpu.x + Math.sign(player.x - cpu.x) * 68, 105, 1425);
}
export function computerShot(state) {
  const cpu = state.tanks[1];
  const player = state.tanks[0];
  cpu.face = cpu.x > player.x ? -1 : 1;
  if (cpu.stock.orbit > 0 && state.turn > 3 && !state.alerts.length && state.turn % 4 === 1) {
    state.aimTarget = player.x;
    return 'orbit';
  }
  if (cpu.stock.armor > 0 && !cpu.armor && cpu.hp < 80 && state.turn % 4 === 3) return 'armor';
  const preferTerrain = state.turn % 6 === 5;
  const weapons = inventory(cpu).filter(key => !WEAPONS[key].defense && !WEAPONS[key].target);
  const target = player.x + (preferTerrain ? 23 : 0) + (rand(state) - .5) * (state.turn < 4 ? 135 : 66);
  let best = { score: Infinity, angle: 29, power: 87, key: weapons[0] };
  for (const key of weapons) {
    const preference = key === weapons[0] ? 0 : preferTerrain && ['crater','heavy','push'].includes(key) ? -12 : 10;
    for (let angle = 13; angle <= 73; angle += 5) {
      for (let power = 19; power <= 100; power += 3) {
        const shot = launch(state, cpu, key, angle, power);
        for (let i = 0; i < 345; i++) {
          advanceProjectile(state, shot, 1 / 60);
          const impact = collision(state, shot);
          if (!impact) continue;
          if (impact.outside || impact.hit === cpu) break;
          const score = Math.abs(shot.x - target) + preference + (impact.barrier ? 65 : 0);
          if (score < best.score) best = { score, angle, power, key };
          break;
        }
      }
    }
  }
  cpu.angle = best.angle;
  cpu.power = best.power;
  return best.key;
}
