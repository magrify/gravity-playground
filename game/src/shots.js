// Gravity Playground screenshot scenes: deterministic set-ups the
// ?shot= URLs request, so a still shows real play: a built tower, parts
// in motion, a collapse, and a car mid-flight off the ramp.

import { MATERIALS, VIEW } from './config.js';
import { explode, makeCircle, stepWorld } from './physics.js';
import { buildBridge, buildCar, buildPyramid, buildTower, rainBalls } from './world.js';

// Small deterministic generator so every shot renders the same scene.
export function seededRandom(seed) {
  let s = seed * 2654435761 % 4294967296;
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}

function settle(state, steps) {
  for (let i = 0; i < steps; i++) stepWorld(state.bodies, state.springs, 1 / 60, state.gravityScale);
}

export function setupShot(state, name) {
  const rnd = seededRandom(7);
  if (name === 'start') {
    buildTower(state.bodies, 660);
    buildCar(state.bodies, state.springs, 270);
    state.bodies.push(makeCircle(930, 620, 24, MATERIALS.rubber, { matName: 'rubber' }));
    state.bodies.push(makeCircle(985, 640, 17, MATERIALS.ice, { matName: 'ice' }));
    settle(state, 70);
    state.message = 'GRAVITY PLAYGROUND: build it, break it, launch it';
    state.messageUntil = 9999;
  } else if (name === 'play') {
    buildTower(state.bodies, 470);
    buildBridge(state.bodies, state.springs);
    buildCar(state.bodies, state.springs, 215);
    rainBalls(state.bodies, 12, rnd);
    settle(state, 42);
    state.message = 'Parts in motion: rain over the tower and bridge';
    state.messageUntil = 9999;
  } else if (name === 'collapse') {
    buildTower(state.bodies, 620);
    buildPyramid(state.bodies, 300);
    settle(state, 80);
    explode(state.bodies, 600, VIEW.groundY - 30, 620, 300);
    burst(state, 600, VIEW.groundY - 40);
    settle(state, 26);
    state.message = 'BOOM! The tower comes down: rebuild it taller';
    state.messageUntil = 9999;
    state.booms = 1;
  } else if (name === 'flight') {
    const car = buildCar(state.bodies, state.springs, 905, 560);
    car.chassis.vx = 300; car.chassis.vy = -390; car.chassis.angle = -0.28;
    for (const w of car.wheels) { w.vx = 300; w.vy = -390; }
    buildTower(state.bodies, 330);
    for (let i = 0; i < 5; i++) {
      const b = makeCircle(120 + i * 55, 300 - i * 36, 15, MATERIALS.rubber, { vx: 420, vy: -60, matName: 'rubber' });
      state.bodies.push(b);
    }
    settle(state, 16);
    state.message = 'Mid-flight! The spring car takes the ramp';
    state.messageUntil = 9999;
  }
  state.shotMode = name;
  // Freeze the composed scene: the still is the scene the setup built,
  // not whatever the live loop has tumbled into by capture time.
  state.paused = true;
}

export function burst(state, x, y) {
  const colors = ['#ffd23f', '#ff7a6b', '#e4572e', '#eef6ff'];
  for (let i = 0; i < 42; i++) {
    const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 320;
    state.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80, life: 0.7 + Math.random() * 0.5, size: 3 + Math.random() * 5, color: colors[i % colors.length] });
  }
}
