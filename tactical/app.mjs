import { WORLD, FRAME, MIN_MOVE_FUEL, MAPS, VEHICLES, WEAPONS, SUPPLIES, createMatch, inventory, move, act, tick, computerPlan, computerShot, clamp } from './simulation.mjs';
import { makeScene } from './scene.mjs';
import { makeAudio } from './audio.mjs';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const results = { win: ['Victory','Enemy vehicle disabled.'], loss: ['Defeat','Your vehicle was disabled.'], draw: ['Draw','Both vehicles were lost in the final exchange.'] };
const app = $('#tactical');
const splash = $('#splash-screen');
const mainMenu = $('[data-screen="menu"]');
const arena = $('[data-screen="arena"]');
const classic = $('#classic-view');
const frame = $('#classic-frame');
const canvas = $('canvas');
const weaponRow = $('#weapon-row');
const modeButton = $('[data-drive-mode]');
const screenPortrait = matchMedia('(orientation: portrait)');
const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) || matchMedia('(pointer: coarse)').matches;
document.body.classList.toggle('mobile-layout', mobile);
$('[data-action="fire"]').hidden = !mobile;
$('[data-fire-key]').hidden = mobile;
modeButton.hidden = mobile;
const settings = { music:.65, effects:.85, mute:false, reduced:matchMedia('(prefers-reduced-motion: reduce)').matches };
try {
  const saved = JSON.parse(localStorage.getItem('battle-cannon:tactical:settings') ?? 'null');
  if (saved) for (const key of Object.keys(settings)) {
    if (typeof saved[key] === typeof settings[key]) settings[key] = typeof saved[key] === 'number' ? clamp(saved[key],0,1) : saved[key];
  }
} catch { /* Storage can be unavailable in private or embedded browsers. */ }
const audio = makeAudio(settings);
const scene = makeScene(canvas);
const overlays = Object.fromEntries($$('[data-overlay]').map(node => [node.dataset.overlay, node]));
const battleInputs = $$('[data-drive], [data-adjust], [data-action="fire"]');
const setup = { map:'ridge', vehicle:'tank' };
let screen = 'splash', match = null, paused = false, options = false, started = false;
let displayNote = '', notice = '', noticeTime = 0, cpu = null, held = null, heldDrive = 0, drivePointer = null;
let lastFrame = performance.now(), accumulator = 0, nextHud = 0;
const keys = new Set();
const steeringArrows = new Set();
let driveMode = false;
const driving = () => driveMode && match.movement >= MIN_MOVE_FUEL;

function switchScreen(next) {
  screen = next;
  app.hidden = !['menu','arena'].includes(next);
  mainMenu.hidden = next !== 'menu';
  arena.hidden = next !== 'arena';
  classic.hidden = next !== 'classic';
  if (next !== 'classic') frame.removeAttribute('src');
  showOverlays();
}
function showOverlays() {
  const rotate = screen === 'arena' && mobile && screenPortrait.matches;
  overlays.rotate.hidden = !rotate;
  overlays.settings.hidden = rotate || !options;
  overlays.pause.hidden = rotate || options || screen !== 'arena' || !paused;
  overlays.result.hidden = rotate || options || paused || screen !== 'arena' || match?.phase !== 'ended';
  arena.inert = screen === 'arena' && (rotate || options || paused || match?.phase === 'ended');
  mainMenu.inert = screen === 'menu' && options;
}
function opening() {
  if (started) return;
  started = true;
  const loading = $('#loading-text');
  loading.textContent = '> TAPE LOADING... <';
  let dots = 0;
  const interval = setInterval(() => {
    dots = (dots + 1) % 4;
    loading.textContent = '> TAPE LOADING' + '.'.repeat(dots) + ' <';
  },300);
  setTimeout(() => {
    clearInterval(interval);
    splash.style.display = 'none';
    switchScreen('menu');
    $('[data-action="start"]').focus();
  },3600);
  audio.unlock();
  if (!settings.mute) {
    try { window.SFX?.tape({ gain:.20 }); }
    catch (error) { console.warn('Retro Wave tape audio is unavailable.', error); }
  }
}
splash.addEventListener('click',opening);
splash.addEventListener('keydown', event => {
  if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); opening(); }
});

function syncSetup() {
  for (const button of $$('[data-choice]')) {
    const [group,value] = button.dataset.choice.split(':');
    button.setAttribute('aria-pressed', String(setup[group] === value));
  }
  const mission = MAPS.find(map => map.id === setup.map);
  const vehicle = VEHICLES[setup.vehicle];
  $('[data-mission-info]').textContent = mission.lesson;
  $('[data-vehicle-info]').textContent = `${vehicle.detail} Starts with ${WEAPONS[vehicle.special].name}.`;
}
for (const [group, parent, entries] of [
  ['map',$('[data-missions]'),MAPS.map(map => [map.id,map.name])],
  ['vehicle',$('[data-vehicles]'),Object.entries(VEHICLES).map(([key,value]) => [key,value.name])]
]) {
  for (const [value,name] of entries) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'choice';
    button.dataset.choice = `${group}:${value}`;
    button.textContent = name;
    if (group === 'map') {
      const tag = document.createElement('small');
      tag.textContent = {
        ridge:'Alpine ridge', supply:'Supply basin', rain:'Wet ground',
        signal:'Orbital uplink', moon:'Low gravity'
      }[value];
      button.append(tag);
    }
    button.addEventListener('click', () => { setup[group] = value; syncSetup(); });
    parent.append(button);
  }
}
syncSetup();
function clearHeld() { keys.clear(); held = null; heldDrive = 0; drivePointer = null; }
function startBattle() {
  const index = MAPS.findIndex(map => map.id === setup.map);
  const enemy = ['tank','rockets','siege','tank','rockets'][index];
  match = createMatch(MAPS[index],setup.vehicle,enemy, (Math.random()*0x100000000) >>> 0);
  cpu = null; notice = ''; noticeTime = 0; accumulator = 0; paused = false; options = false;
  driveMode = false; clearHeld(); scene.reset();
  switchScreen('arena');
  audio.resetBattle(match.map.id);
  if (canAct()) audio.update('battle',match.map.id);
  requestAnimationFrame(() => canvas.focus({ preventScroll:true }));
  renderHud();
}
function canAct() {
  return screen === 'arena' && !paused && !options && !(mobile && screenPortrait.matches) &&
    !document.hidden && match?.active === 0 && match.phase === 'aim';
}
function adjust(field,direction) {
  if (!canAct()) return;
  const tank = match.tanks[0];
  if (field === 'target') { match.aimTarget = clamp(match.aimTarget + direction*22,28,WORLD.width-28); return; }
  if (field === 'angle') tank.angle = clamp(tank.angle+direction,8,82);
  if (field === 'power') tank.power = clamp(tank.power+direction,0,100);
}
function fire() {
  if (!canAct()) return;
  if (act(match)) { driveMode = false; clearHeld(); renderHud(); }
  else { notice = 'That defense is already in place.'; noticeTime = 2; }
}
function togglePause(next) {
  if (screen !== 'arena' || match?.phase === 'ended') return;
  paused = next;
  displayNote = '';
  clearHeld();
  showOverlays();
  (next ? $('[data-action="resume"]') : canvas).focus({ preventScroll:true });
}
async function fullscreen() {
  const root = document.documentElement;
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (root.requestFullscreen) await root.requestFullscreen();
    else if (root.webkitRequestFullscreen) await root.webkitRequestFullscreen();
    else throw new Error('Fullscreen unavailable');
    displayNote = '';
  } catch {
    displayNote = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (mobile && navigator.platform === 'MacIntel')
      ? 'For a larger view on iPhone, use Safari’s Share menu, add the game to your Home Screen, and open it as a web app.'
      : 'This browser cannot enter fullscreen here. The game uses the available landscape area.';
  }
  $('[data-feedback]').textContent = displayNote;
  $('[data-pause-message]').textContent = displayNote || 'Return to your current turn when ready.';
}
document.addEventListener('fullscreenchange',() => {
  $$('[data-action="fullscreen"]').forEach(button => { button.textContent = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen'; });
});
for (const button of $$('[data-action]')) {
  button.addEventListener('click', () => {
    audio.unlock();
    switch (button.dataset.action) {
      case 'start': startBattle(); break;
      case 'fire': if (mobile) fire(); break;
      case 'pause': togglePause(true); break;
      case 'resume': togglePause(false); break;
      case 'fullscreen': void fullscreen(); break;
      case 'settings': options = true; clearHeld(); showOverlays(); $('[data-setting="music"]').focus(); break;
      case 'close-settings':
        options = false; showOverlays();
        (screen === 'arena' ? $('[data-action="resume"]') : $('[data-action="settings"]')).focus(); break;
      case 'menu':
        paused = false; options = false; match = null; clearHeld(); switchScreen('menu');
        $('[data-action="start"]').focus(); break;
      case 'classic':
        switchScreen('classic'); frame.src = './flashback/index.html';
        $('#back-from-classic').focus(); break;
    }
  });
}
$('#back-from-classic').addEventListener('click', () => {
  audio.unlock();
  switchScreen('menu');
  $('[data-action="classic"]').focus();
});
for (const input of $$('[data-setting]')) {
  const key = input.dataset.setting;
  if (input.type === 'checkbox') input.checked = settings[key];
  else input.value = Math.round(settings[key]*100);
  input.addEventListener('input', () => {
    settings[key] = input.type === 'checkbox' ? input.checked : Number(input.value)/100;
    try { localStorage.setItem('battle-cannon:tactical:settings',JSON.stringify(settings)); } catch { /* Opt out of persistence. */ }
    audio.unlock(); audio.mix();
  });
}
for (const button of $$('[data-drive]')) {
  button.addEventListener('pointerdown', e => {
    if (!canAct() || !e.isPrimary) return;
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    drivePointer = e.pointerId;
    heldDrive = Number(button.dataset.drive);
    move(match,heldDrive,.05);
  });
  const release = e => { if (drivePointer === e.pointerId) { heldDrive = 0; drivePointer = null; } };
  ['pointerup','pointercancel','lostpointercapture'].forEach(type => button.addEventListener(type, release));
  button.addEventListener('click', e => {
    if (canAct() && e.detail === 0) move(match,Number(button.dataset.drive),.11);
  });
}
for (const button of $$('[data-adjust]')) {
  const [field,value] = button.dataset.adjust.split(':');
  const direction = Number(value);
  button.addEventListener('pointerdown', e => {
    if (!canAct() || !e.isPrimary) return;
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    adjust(field,direction);
    held = { field,direction,pointer:e.pointerId,next:performance.now()+265 };
  });
  const release = e => { if (held?.pointer === e.pointerId) held = null; };
  ['pointerup','pointercancel','lostpointercapture'].forEach(type => button.addEventListener(type, release));
  button.addEventListener('click', e => { if (e.detail === 0) adjust(field,direction); });
}
function toggleDriveMode() {
  if (mobile || !canAct() || match.movement < MIN_MOVE_FUEL) return;
  keys.delete('ArrowLeft');
  keys.delete('ArrowRight');
  driveMode = !driveMode;
  renderHud();
}
modeButton.addEventListener('click',toggleDriveMode);

window.addEventListener('keydown', e => {
  if (screen !== 'arena' || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'Escape' && !options) {
    e.preventDefault();
    togglePause(!paused);
    return;
  }
  if (!canAct()) return;
  if (!mobile && e.code === 'KeyM') {
    e.preventDefault();
    if (!e.repeat) toggleDriveMode();
    return;
  }
  if (!mobile && e.code === 'Space') {
    e.preventDefault();
    if (!e.repeat) fire();
    return;
  }
  if (mobile && e.target.closest?.('button,input') && e.code.startsWith('Arrow')) return;
  if (e.code === 'KeyA' || e.code === 'KeyD') {
    e.preventDefault();
    if (!e.repeat) keys.add(e.code);
  } else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
    e.preventDefault();
    if (!e.repeat) steeringArrows.delete(e.code);
    if (mobile || driving()) {
      if (!e.repeat) {
        keys.add(e.code);
        if (!mobile) steeringArrows.add(e.code);
      }
    } else if (!steeringArrows.has(e.code)) {
      const weapon = WEAPONS[match.selected];
      if (!weapon.defense) adjust(weapon.target ? 'target' : 'power',e.code === 'ArrowRight' ? 1 : -1);
    }
  } else if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
    e.preventDefault();
    const weapon = WEAPONS[match.selected];
    if (mobile || (!weapon.target && !weapon.defense)) adjust('angle',e.code === 'ArrowUp' ? 1 : -1);
  } else if (e.code === 'KeyW' || e.code === 'KeyS') {
    e.preventDefault();
    adjust('power',e.code === 'KeyW' ? 1 : -1);
  }
});
window.addEventListener('keyup',e => {
  keys.delete(e.code);
  steeringArrows.delete(e.code);
});
window.addEventListener('blur',clearHeld);
screenPortrait.addEventListener('change',() => { clearHeld(); showOverlays(); });
document.addEventListener('visibilitychange',() => {
  clearHeld();
  if (document.hidden && screen === 'arena' && match?.phase !== 'ended') { paused = true; showOverlays(); }
});
weaponRow.addEventListener('click', e => {
  const button = e.target.closest('[data-ammo]');
  if (!button || !canAct()) return;
  match.selected = button.dataset.ammo;
  driveMode = false;
  renderHud();
});
canvas.addEventListener('pointerdown', e => {
  if (canAct() && match.selected === 'orbit') match.aimTarget = Math.round(scene.worldX(e.clientX));
});

function text(selector,next) {
  const el = $(selector);
  if (el.textContent !== next) el.textContent = next;
}
let optionKey = '';
function weaponSlot(key, count) {
  const { name,help } = WEAPONS[key];
  const option = document.createElement('button');
  option.type = 'button';
  option.dataset.ammo = key;
  option.title = `${name} · ${help}`;
  option.setAttribute('aria-label',`${name}, ${count === '∞' ? 'unlimited ammo' : count + ' remaining'}. ${help}`);
  const icon = document.createElement('img');
  icon.src = `./tactical/art/weapons/${key}.webp`;
  icon.alt = '';
  icon.draggable = false;
  const stock = document.createElement('strong');
  stock.textContent = count;
  option.append(icon,stock);
  return option;
}
function renderHud() {
  const [player, enemy] = match.tanks;
  const ready = canAct();
  const turn = match.phase === 'ended' ? 'Battle complete' : match.phase === 'resolving' ? 'Resolving shot' :
    match.active ? 'CPU turn' : 'Your turn';
  text('[data-turn]',turn);
  const weather = match.map.moon ? 'LOW GRAVITY · NO WIND' :
    `${match.wind ? 'WIND ' + (match.wind < 0 ? '←' : '→') + ' ' + Math.abs(match.wind) : 'CALM'}${match.map.rain ? ' · RAIN' : ''}`;
  text('[data-weather]', `${match.map.name.toUpperCase()}  /  ${weather}`);
  for (const [side,tank] of [['your',player],['cpu',enemy]]) {
    const max = VEHICLES[tank.kind].hp;
    text(`[data-${side}-hp]`, `${tank.hp}/${max}`);
    const meter = $(`[data-${side}-meter]`);
    meter.max = max; meter.value = tank.hp;
  }
  const meter = $('[data-move-meter]');
  meter.max = VEHICLES[player.kind].movement;
  meter.value = match.active === 0 ? match.movement : 0;
  const standard = VEHICLES[player.kind].standard;
  const weapons = inventory(player);
  const count = key => key === standard ? '∞' : player.stock[key];
  const optionsKey = weapons.map(key => `${key}:${count(key)}`).join('|');
  if (optionKey !== optionsKey) {
    optionKey = optionsKey;
    weaponRow.replaceChildren(...weapons.map(key => weaponSlot(key,count(key))));
  }
  const key = match.active === 0 && weapons.includes(match.selected) ? match.selected : standard;
  for (const option of weaponRow.children) {
    const selected = String(option.dataset.ammo === key);
    if (option.getAttribute('aria-pressed') !== selected) option.setAttribute('aria-pressed',selected);
    option.disabled = !ready;
  }
  const activeItem = WEAPONS[key];
  text('[data-weapon-detail]',`${activeItem.name} · ${activeItem.help}`);
  $('[data-angle-controls]').hidden = !!(activeItem.target || activeItem.defense);
  $('[data-power-controls]').hidden = !!(activeItem.target || activeItem.defense);
  $('[data-target-controls]').hidden = !activeItem.target;
  text('[data-angle]',`ANGLE ${player.angle}°`);
  text('[data-power]',`POWER ${player.power}%`);
  const action = activeItem.target ? 'Call strike' : activeItem.defense ? 'Deploy' : 'Fire';
  text('[data-action="fire"]',action);
  text('[data-fire-label]',action);
  $('[data-fire-key]').dataset.ready = String(ready);
  for (const input of battleInputs) input.disabled = !ready || (input.hasAttribute('data-drive') && match.movement < (mobile ? .2 : MIN_MOVE_FUEL));
  const isDriveMode = ready && driving();
  modeButton.disabled = !ready || match.movement < MIN_MOVE_FUEL;
  modeButton.setAttribute('aria-pressed',String(isDriveMode));
  text('[data-drive-mode-label]',isDriveMode ? 'Finish driving' : 'Drive mode');
  const supplies = [...new Set(match.crates.map(crate => SUPPLIES[crate.kind].name))];
  const hazard = match.fieldHazard;
  const help = hazard ? hazard.stage === 'falling' ? `${hazard.name} incoming!` :
    `${hazard.name} marked.${ready ? ' Drive out of the zone before firing.' : ''}` :
    noticeTime > 0 ? notice : match.alerts.length ? 'Incoming orbital strike. Leave the marked zone.' :
    ready && activeItem.target ? (mobile ? 'Tap the battlefield to place the orbital marker.' :
      isDriveMode ? 'Drive mode · ← / → drive · M returns to targeting' : '← / → place orbital marker · Space calls strike') :
    ready && activeItem.defense ? activeItem.help :
    !mobile && ready ? (isDriveMode ? 'Drive mode · ← / → drive · ↑ / ↓ angle · M returns to aiming' :
      'Aim mode · ↑ / ↓ angle · ← / → power · Space fires') :
    match.turn === 0 && mobile ? match.map.lesson : supplies.length ? `Field supply · ${supplies.join(' · ')}` : '';
  text('[data-battle-help]',help);
  $('[data-battle-help]').hidden = !help;
}
function advance(dt) {
  const [player,opponent] = match.tanks;
  player.moving = opponent.moving = false;
  if (match.phase === 'aim') {
    const face = Math.sign(opponent.x-player.x);
    if (face) { player.face = face; opponent.face = -face; }
    if (match.active === 0) {
      const useArrowDrive = mobile || driving();
      const direction = heldDrive || Number(keys.has('KeyD') || useArrowDrive && keys.has('ArrowRight')) -
        Number(keys.has('KeyA') || useArrowDrive && keys.has('ArrowLeft'));
      move(match,direction,dt);
    } else {
      if (!cpu || cpu.turn !== match.turn) cpu = { turn:match.turn, target:computerPlan(match), time:0 };
      cpu.time += dt;
      if (cpu.time > .37) {
        const difference = cpu.target-opponent.x;
        const driving = Math.abs(difference) > 4 && cpu.time < 2.8 && move(match,Math.sign(difference),dt);
        if (!driving && cpu.time > .88) act(match,computerShot(match));
      }
    }
  }
  tick(match,dt);
  if (match.phase !== 'aim' || match.active !== 0 || match.movement < MIN_MOVE_FUEL) driveMode = false;
}
function loop(now) {
  const dt = Math.min(.06, (now-lastFrame)/1000);
  lastFrame = now;
  const running = screen === 'arena' && !paused && !options && !document.hidden && !(mobile && screenPortrait.matches);
  const human = match?.tanks[0];
  const danger = human?.hp > 0 ? human.hp <= VEHICLES[human.kind].hp * .25 : undefined;
  audio.update(document.hidden ? 'silent' : screen === 'menu' ? 'menu' :
    !running ? 'silent' : match?.phase === 'ended' ? 'result' : 'battle',match?.map.id,danger);
  if (running && match && match.phase !== 'ended') {
    if (held && now > held.next) { adjust(held.field,held.direction); held.next=now+72; }
    accumulator += dt;
    while (accumulator >= FRAME && match.phase !== 'ended') { advance(FRAME); accumulator -= FRAME; }
    for (const event of match.events.splice(0)) {
      scene.onEvent(event); audio.event(event);
      if (event.type === 'hazard-impact') { notice = `${event.name} hit the battlefield.`; noticeTime = 2.2; }
      if (event.type === 'pickup' && event.side === 0) { notice = `Collected ${SUPPLIES[event.kind].name}`; noticeTime = 2.2; }
      if (event.type === 'result') {
        const [title, detail] = results[event.result];
        text('[data-result-title]',title);
        text('[data-result-detail]',`${detail} ${match.turn+1} turns · ${match.map.name}.`);
        showOverlays();
        overlays.result.querySelector('[data-action="start"]').focus({ preventScroll:true });
      }
    }
    noticeTime -= dt;
  }
  if (screen === 'arena' && match) {
    if (now >= nextHud) { renderHud(); nextHud = now + 85; }
    scene.paint(match, running ? dt : 0, settings.reduced);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
