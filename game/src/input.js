// Gravity Playground input: pointer drag and throw, tool clicks, and
// keyboard shortcuts. It reports to callbacks the game wires in main.js.

export function bindInput(canvas, handlers) {
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
  };
  let last = null, lastT = 0;
  canvas.addEventListener('pointerdown', (e) => {
    const p = pos(e); last = p; lastT = performance.now();
    canvas.setPointerCapture(e.pointerId);
    handlers.onDown(p);
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = pos(e);
    handlers.onMove(p, last, performance.now() - lastT);
    last = p; lastT = performance.now();
  });
  const up = (e) => { handlers.onUp(pos(e)); last = null; };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') { e.preventDefault(); handlers.onKey('pause'); }
    else if (e.code === 'KeyC') handlers.onKey('clear');
    else if (e.code === 'KeyG') handlers.onKey('gravity');
    else if (e.code === 'KeyR') handlers.onKey('rain');
    else if (e.code === 'KeyT') handlers.onKey('tower');
    else if (e.code === 'Digit1') handlers.onKey('tool0');
    else if (e.code === 'Digit2') handlers.onKey('tool1');
    else if (e.code === 'Digit3') handlers.onKey('tool2');
    else if (e.code === 'Digit4') handlers.onKey('tool3');
  });
}

// Topmost dynamic or static body under a point, or null.
export function pickBody(bodies, p) {
  for (let i = bodies.length - 1; i >= 0; i--) {
    const b = bodies[i];
    if (b.shape === 'circle') { if (Math.hypot(p.x - b.x, p.y - b.y) <= b.r + 4) return b; }
    else {
      const c = Math.cos(-b.angle), s = Math.sin(-b.angle);
      const lx = (p.x - b.x) * c - (p.y - b.y) * s, ly = (p.x - b.x) * s + (p.y - b.y) * c;
      if (Math.abs(lx) <= b.w / 2 + 3 && Math.abs(ly) <= b.h / 2 + 3) return b;
    }
  }
  return null;
}
