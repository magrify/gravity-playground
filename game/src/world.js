// Gravity Playground world building: the yard, its static frame, and the
// preset constructions (tower, pyramid, bridge with springs, spring car,
// ramp) that a player can spawn, break and rebuild.

import { MATERIALS, VIEW } from './config.js';
import { makeBox, makeCircle } from './physics.js';

export function makeYard() {
  const bodies = [];
  const stone = MATERIALS.stone, steel = MATERIALS.steel;
  const ground = makeBox(VIEW.width / 2, VIEW.groundY + 22, VIEW.width + 400, 44, stone, { isStatic: true, matName: 'stone' });
  ground.isGround = true; bodies.push(ground);
  bodies.push(makeBox(-18, VIEW.height / 2, 36, VIEW.height * 2, steel, { isStatic: true, matName: 'steel' }));
  bodies.push(makeBox(VIEW.width + 18, VIEW.height / 2, 36, VIEW.height * 2, steel, { isStatic: true, matName: 'steel' }));
  // A low shelf on the left and a ramp on the right give builds somewhere to go.
  bodies.push(makeBox(190, 520, 300, 18, steel, { isStatic: true, matName: 'steel' }));
  const ramp = makeBox(1095, 610, 300, 16, steel, { isStatic: true, angle: -0.32, matName: 'steel' });
  ramp.isRamp = true; bodies.push(ramp);
  return bodies;
}

export function buildTower(bodies, cx = 640, baseY = VIEW.groundY) {
  const wood = MATERIALS.wood, stone = MATERIALS.stone;
  let y = baseY;
  const rows = [
    () => { bodies.push(makeBox(cx - 52, y - 21, 96, 42, wood, { matName: 'wood' })); bodies.push(makeBox(cx + 52, y - 21, 96, 42, wood, { matName: 'wood' })); },
    () => bodies.push(makeBox(cx, y - 15, 230, 30, wood, { matName: 'wood' })),
    () => { bodies.push(makeBox(cx - 46, y - 20, 84, 40, stone, { matName: 'stone' })); bodies.push(makeBox(cx + 46, y - 20, 84, 40, stone, { matName: 'stone' })); },
    () => bodies.push(makeBox(cx, y - 14, 200, 28, wood, { matName: 'wood' })),
    () => bodies.push(makeBox(cx, y - 22, 88, 44, wood, { matName: 'wood' })),
    () => { // A cradle of two cubes keeps the crown ball from rolling off.
      bodies.push(makeBox(cx - 34, y - 9, 18, 18, stone, { matName: 'stone' }));
      bodies.push(makeBox(cx + 34, y - 9, 18, 18, stone, { matName: 'stone' }));
      bodies.push(makeCircle(cx, y - 20, 20, MATERIALS.rubber, { matName: 'rubber' }));
    },
  ];
  const heights = [42, 30, 40, 28, 44, 40];
  rows.forEach((row, i) => { row(); y -= heights[i]; });
  return bodies;
}

export function buildPyramid(bodies, cx = 380, baseY = VIEW.groundY) {
  const stone = MATERIALS.stone;
  const s = 46;
  for (let row = 0; row < 4; row++) {
    const n = 4 - row; const y = baseY - s / 2 - row * (s + 1);
    for (let i = 0; i < n; i++) bodies.push(makeBox(cx + (i - (n - 1) / 2) * (s + 2), y, s, s, stone, { matName: 'stone' }));
  }
  bodies.push(makeCircle(cx, baseY - 4 * (s + 1) - 20, 20, MATERIALS.rubber, { matName: 'rubber' }));
  return bodies;
}

export function buildBridge(bodies, springs, baseY = VIEW.groundY) {
  const wood = MATERIALS.wood, stone = MATERIALS.stone;
  const pillarL = makeBox(760, baseY - 60, 54, 120, stone, { isStatic: true, matName: 'stone' });
  const pillarR = makeBox(1010, baseY - 60, 54, 120, stone, { isStatic: true, matName: 'stone' });
  bodies.push(pillarL, pillarR);
  // One long deck plank resting on both pillar tops, tied down by
  // springs, with a crate and a ball waiting to be knocked off.
  const deckPlank = makeBox(885, baseY - 128, 290, 16, wood, { matName: 'wood' });
  const crate = makeBox(845, baseY - 159, 46, 46, wood, { matName: 'wood' });
  const ball = makeCircle(945, baseY - 152, 16, MATERIALS.rubber, { matName: 'rubber' });
  bodies.push(deckPlank, crate, ball);
  const anchor = (pillar) => springs.push({ a: deckPlank, b: pillar, rest: Math.hypot(deckPlank.x - pillar.x, deckPlank.y - pillar.y), stiff: 0.8, damp: 0.12 });
  anchor(pillarL); anchor(pillarR);
  return [deckPlank];
}

export function buildCar(bodies, springs, cx = 300, baseY = VIEW.groundY) {
  const chassis = makeBox(cx, baseY - 58, 150, 26, MATERIALS.steel, { matName: 'steel' });
  const cab = makeBox(cx - 8, baseY - 84, 74, 28, MATERIALS.rubber, { matName: 'rubber' });
  const w1 = makeCircle(cx - 52, baseY - 24, 24, MATERIALS.rubber, { matName: 'rubber' });
  const w2 = makeCircle(cx + 52, baseY - 24, 24, MATERIALS.rubber, { matName: 'rubber' });
  bodies.push(chassis, cab, w1, w2);
  springs.push({ a: chassis, b: w1, rest: 62, stiff: 1.4, damp: 0.2 });
  springs.push({ a: chassis, b: w2, rest: 62, stiff: 1.4, damp: 0.2 });
  springs.push({ a: chassis, b: cab, rest: 30, stiff: 1.2, damp: 0.2 });
  return { chassis, wheels: [w1, w2] };
}

export function rainBalls(bodies, count = 16, seedFn) {
  for (let i = 0; i < count; i++) {
    const x = 120 + seedFn() * 1040, y = 90 + seedFn() * 180;
    const mat = [MATERIALS.rubber, MATERIALS.ice, MATERIALS.wood][i % 3];
    bodies.push(makeCircle(x, y, 13 + seedFn() * 13, mat, { vx: (seedFn() - 0.5) * 120, matName: 'mix' }));
  }
  return bodies;
}

// Height of the tallest stack of settled parts above the ground, in px.
// A part flying through the air is not a stack, so fast parts do not count.
export function towerHeight(bodies) {
  let top = VIEW.groundY;
  for (const b of bodies) {
    if (b.isStatic) continue;
    if (Math.hypot(b.vx, b.vy) > 130) continue;
    if (b.y < top) top = b.y;
  }
  return Math.max(0, Math.round(VIEW.groundY - top));
}
