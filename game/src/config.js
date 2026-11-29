// Gravity Playground config: world size, physics tuning, palette and tools.
// One place for every number the rest of the game reads.

export const VIEW = { width: 1280, height: 800, groundY: 716 };

export const PHYSICS = {
  gravity: 1500,        // px per second squared, downward
  substeps: 3,          // physics substeps per frame step
  iterations: 8,        // contact solver passes per substep
  airDrag: 0.08,        // gentle velocity damping per second
  sleepSpeed: 9,        // below this a body may settle
  maxBodies: 220,
};

export const MATERIALS = {
  wood:  { density: 0.9, friction: 0.65, restitution: 0.12, fill: '#c98d4e', edge: '#8a5a28', label: 'Wood' },
  steel: { density: 2.4, friction: 0.35, restitution: 0.28, fill: '#9fb4c4', edge: '#5d7488', label: 'Steel' },
  rubber:{ density: 0.7, friction: 0.9,  restitution: 0.82, fill: '#e4572e', edge: '#9c3418', label: 'Rubber' },
  ice:   { density: 0.8, friction: 0.05, restitution: 0.35, fill: '#bfe9f5', edge: '#6fb6cc', label: 'Ice' },
  stone: { density: 1.8, friction: 0.8,  restitution: 0.05, fill: '#8d8d96', edge: '#55555e', label: 'Stone' },
};

export const TOOLS = [
  { id: 'drag',   label: 'Drag / Throw', hint: 'Drag any part to move it, flick to throw it' },
  { id: 'ball',   label: 'Ball',         hint: 'Click the yard to drop a bouncy ball' },
  { id: 'box',    label: 'Crate',        hint: 'Click the yard to add a wooden crate' },
  { id: 'plank',  label: 'Plank',        hint: 'Click the yard to lay a long plank' },
  { id: 'balloon',label: 'Balloon Ball', hint: 'Click high up: a light ball that falls slowly' },
  { id: 'bomb',   label: 'Bomb',         hint: 'Click the yard to plant a bomb, click it again to boom' },
  { id: 'erase',  label: 'Eraser',       hint: 'Click a part to remove it' },
];

export const PALETTE = {
  skyTop: '#17283f', skyBottom: '#2d4a68', ground: '#3d5a3a', groundEdge: '#6aa84f',
  panel: '#101c2c', panelEdge: '#33506e', text: '#eef6ff', dim: '#9db8d2',
  accent: '#ffd23f', good: '#7be495', bad: '#ff7a6b',
};

export const CHALLENGE = {
  towerHeight: 300,   // px above the ground that earns the tower star
  towerBodies: 8,     // stacked parts that must take part
};
