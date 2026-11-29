// Gravity Playground: a physics sandbox game. Spawn balls, crates,
// planks, balloon balls and bombs, stack a tower to earn the star, build
// a spring bridge and a spring car, flip gravity, then blow it all up
// and build it better. Vanilla JS and canvas, no library, no network.

import { CHALLENGE, MATERIALS, PHYSICS, TOOLS, VIEW } from './config.js';
import { explode, makeBox, makeCircle, stepWorld } from './physics.js';
import { drawScene } from './render.js';
import { bindInput, pickBody } from './input.js';
import { buildBridge, buildCar, buildPyramid, buildTower, makeYard, rainBalls, towerHeight } from './world.js';
import { burst, seededRandom, setupShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width; canvas.height = VIEW.height;
const toolBar = document.getElementById('tools');
const presetBar = document.getElementById('presets');
const hud = document.getElementById('hud');
const hint = document.getElementById('hint');
const statusEl = document.getElementById('status');

const state = {
  bodies: makeYard(), springs: [], particles: [],
  tool: 'drag', paused: false, gravityScale: 1, time: 0,
  dragBody: null, mouse: null, booms: 0, spawned: 0, starWon: false,
  message: '', messageUntil: 0, shotMode: '',
};
const rnd = seededRandom(3);

function say(text, seconds = 2.4) { state.message = text; state.messageUntil = state.time + seconds; }
function dynamicCount() { return state.bodies.filter((b) => !b.isStatic).length; }

function addBody(b) {
  if (dynamicCount() >= PHYSICS.maxBodies) { say('The yard is full: clear some parts first'); return null; }
  state.bodies.push(b); state.spawned++; return b;
}
function spawnForTool(p) {
  const y = Math.min(p.y, VIEW.groundY - 20);
  if (state.tool === 'ball') addBody(makeCircle(p.x, y, 20, MATERIALS.rubber, { matName: 'rubber' }));
  else if (state.tool === 'box') addBody(makeBox(p.x, y, 46, 46, MATERIALS.wood, { angle: (rnd() - 0.5) * 0.3, matName: 'wood' }));
  else if (state.tool === 'plank') addBody(makeBox(p.x, y, 150, 20, MATERIALS.wood, { angle: (rnd() - 0.5) * 0.2, matName: 'wood' }));
  else if (state.tool === 'balloon') addBody(makeCircle(p.x, Math.min(y, 300), 22, MATERIALS.ice, { isBalloon: true, matName: 'ice' }));
  else if (state.tool === 'bomb') { const b = addBody(makeCircle(p.x, y, 18, MATERIALS.stone, { isBomb: true, fuse: -1, matName: 'stone' })); if (b) say('Bomb planted: click it to set it off'); }
}

function boomAt(x, y) {
  explode(state.bodies, x, y, 640, 300); burst(state, x, y); state.booms++;
  say('BOOM! Pieces: ' + dynamicCount() + '  Booms: ' + state.booms);
}

function clearDynamic() {
  state.bodies = state.bodies.filter((b) => b.isStatic);
  state.springs = []; state.starWon = false; say('Yard cleared');
}

const PRESETS = [
  { id: 'tower', label: 'Tower', run: () => { buildTower(state.bodies, 500 + rnd() * 260); say('Tower built: now knock it down or stack it taller'); } },
  { id: 'pyramid', label: 'Pyramid', run: () => { buildPyramid(state.bodies, 240 + rnd() * 200); say('Pyramid built'); } },
  { id: 'bridge', label: 'Spring Bridge', run: () => { buildBridge(state.bodies, state.springs); say('Spring bridge built: drop a ball on it'); } },
  { id: 'car', label: 'Spring Car', run: () => { buildCar(state.bodies, state.springs, 260 + rnd() * 300); say('Spring car built: drag it, or launch it off the ramp'); } },
  { id: 'rain', label: 'Ball Rain', run: () => { rainBalls(state.bodies, 16, rnd); say('Ball rain!'); } },
  { id: 'gravity', label: 'Flip Gravity', run: () => { state.gravityScale = state.gravityScale === 1 ? -0.55 : 1; say(state.gravityScale < 0 ? 'Gravity flipped: everything floats up' : 'Gravity back to normal'); } },
  { id: 'pause', label: 'Pause', run: () => { state.paused = !state.paused; say(state.paused ? 'Paused' : 'Running'); } },
  { id: 'clear', label: 'Clear', run: clearDynamic },
];

function buildToolbar() {
  for (const tool of TOOLS) {
    const btn = document.createElement('button');
    btn.textContent = tool.label; btn.dataset.tool = tool.id;
    if (tool.id === state.tool) btn.classList.add('active');
    btn.addEventListener('click', () => selectTool(tool.id));
    toolBar.appendChild(btn);
  }
  for (const preset of PRESETS) {
    const btn = document.createElement('button');
    btn.textContent = preset.label;
    btn.addEventListener('click', preset.run);
    presetBar.appendChild(btn);
  }
}
function selectTool(id) {
  state.tool = id;
  for (const btn of toolBar.querySelectorAll('button')) btn.classList.toggle('active', btn.dataset.tool === id);
  const tool = TOOLS.find((t) => t.id === id);
  if (tool) hint.textContent = tool.hint;
}

bindInput(canvas, {
  onDown(p) {
    state.mouse = p;
    const hit = pickBody(state.bodies, p);
    if (state.tool === 'erase') {
      if (hit && !hit.isStatic) { state.bodies = state.bodies.filter((b) => b !== hit); state.springs = state.springs.filter((s) => s.a !== hit && s.b !== hit); say('Removed'); }
      return;
    }
    if (hit && hit.isBomb) { boomAt(hit.x, hit.y); state.bodies = state.bodies.filter((b) => b !== hit); return; }
    if (state.tool === 'drag') {
      if (hit && !hit.isStatic) { state.dragBody = hit; hit.vx = 0; hit.vy = 0; hit.av = 0; }
    } else spawnForTool(p);
  },
  onMove(p, last, dtMs) {
    state.mouse = p;
    if (state.dragBody && last) {
      const dt = Math.max(dtMs, 1) / 1000;
      state.dragBody.vx = (p.x - last.x) / dt * 0.45;
      state.dragBody.vy = (p.y - last.y) / dt * 0.45;
      state.dragBody.x += (p.x - state.dragBody.x) * 0.55;
      state.dragBody.y += (p.y - state.dragBody.y) * 0.55;
    }
  },
  onUp() {
    if (state.dragBody) { state.dragBody.vx *= 1.6; state.dragBody.vy *= 1.6; state.dragBody = null; }
  },
  onKey(action) {
    if (action === 'pause') PRESETS.find((p) => p.id === 'pause').run();
    else if (action === 'clear') clearDynamic();
    else if (action === 'gravity') PRESETS.find((p) => p.id === 'gravity').run();
    else if (action === 'rain') PRESETS.find((p) => p.id === 'rain').run();
    else if (action === 'tower') PRESETS.find((p) => p.id === 'tower').run();
    else if (action.startsWith('tool')) selectTool(TOOLS[Number(action.slice(4))].id);
  },
});

function updateHud() {
  const h = towerHeight(state.bodies);
  if (!state.starWon && h >= CHALLENGE.towerHeight) {
    state.starWon = true;
    if (!state.shotMode) say('Tower star earned: ' + h + ' px tall. Now break it your way');
  }
  hud.textContent = 'Parts ' + dynamicCount() + '  |  Tallest stack ' + h + ' px' +
    (state.starWon ? '  |  Tower star: YES' : '  |  Tower star at ' + CHALLENGE.towerHeight + ' px') +
    '  |  Booms ' + state.booms + '  |  Gravity ' + (state.gravityScale < 0 ? 'FLIPPED' : 'normal');
  statusEl.textContent = hud.textContent;
}

let lastT = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - lastT) / 1000); lastT = now;
  if (!state.paused) {
    state.time += dt;
    stepWorld(state.bodies, state.springs, dt, state.gravityScale);
    for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; p.life -= dt * 1.4; }
    state.particles = state.particles.filter((p) => p.life > 0);
    // Keep runaway parts inside the yard.
    for (const b of state.bodies) {
      if (b.isStatic) continue;
      b.x = Math.max(14, Math.min(VIEW.width - 14, b.x));
      if (b.y > VIEW.groundY + 60) { b.y = VIEW.groundY - 20; b.vy = -Math.abs(b.vy) * 0.3; }
      if (b.y < -80) { b.y = -70; b.vy = Math.abs(b.vy) * 0.3; }
    }
  }
  drawScene(ctx, state);
  updateHud();
  requestAnimationFrame(frame);
}

// Boot: a starter build so the yard is alive at once, or a shot scene.
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
buildToolbar();
selectTool('drag');
if (shot) setupShot(state, shot);
else { buildTower(state.bodies, 660); buildCar(state.bodies, state.springs, 280); say('Build it, break it, launch it'); }
window.__gravityPlayground = state;
requestAnimationFrame(frame);
