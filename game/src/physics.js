// Gravity Playground physics: rigid circles and rotated boxes with an
// impulse solver, friction, restitution, springs and radial blasts.
// No library: bodies, contacts and constraints are all defined here.

import { PHYSICS } from './config.js';

let nextId = 1;

export function makeCircle(x, y, r, mat, opts = {}) {
  const mass = Math.PI * r * r * mat.density * 0.01;
  return baseBody('circle', x, y, mat, opts, mass, 0.5 * mass * r * r, { r });
}
export function makeBox(x, y, w, h, mat, opts = {}) {
  const mass = w * h * mat.density * 0.01;
  return baseBody('box', x, y, mat, opts, mass, (mass * (w * w + h * h)) / 12, { w, h });
}
function baseBody(shape, x, y, mat, opts, mass, inertia, dims) {
  const isStatic = !!opts.isStatic;
  return {
    id: nextId++, shape, x, y, vx: opts.vx || 0, vy: opts.vy || 0,
    angle: opts.angle || 0, av: opts.av || 0,
    mass: isStatic ? Infinity : mass, invMass: isStatic ? 0 : 1 / mass,
    inertia: isStatic ? Infinity : inertia, invInertia: isStatic ? 0 : 1 / inertia,
    friction: mat.friction, restitution: mat.restitution, fill: mat.fill, edge: mat.edge,
    matName: opts.matName || '', isStatic, isBalloon: !!opts.isBalloon,
    isBomb: !!opts.isBomb, fuse: opts.fuse ?? -1, born: 0, sleepy: 0, ...dims,
  };
}

// World axes of a box at its current angle.
function axes(b) {
  const c = Math.cos(b.angle), s = Math.sin(b.angle);
  return [{ x: c, y: s }, { x: -s, y: c }];
}
function corners(b) {
  const [a, d] = axes(b); const hw = b.w / 2, hh = b.h / 2; const out = [];
  for (const [sx, sy] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) {
    out.push({ x: b.x + a.x * hw * sx + d.x * hh * sy, y: b.y + a.y * hw * sx + d.y * hh * sy });
  }
  return out;
}
function radiusOn(b, axis) {
  if (b.shape === 'circle') return b.r;
  const [a, d] = axes(b);
  return (b.w / 2) * Math.abs(axis.x * a.x + axis.y * a.y) + (b.h / 2) * Math.abs(axis.x * d.x + axis.y * d.y);
}

// Contact finders. Each returns {nx, ny, pen, px, py} or null.
function circleCircle(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y; const rr = a.r + b.r; const d2 = dx * dx + dy * dy;
  if (d2 >= rr * rr || d2 === 0) return d2 === 0 ? { nx: 1, ny: 0, pen: rr, px: a.x, py: a.y } : null;
  const d = Math.sqrt(d2);
  return { nx: dx / d, ny: dy / d, pen: rr - d, px: a.x + (dx / d) * a.r, py: a.y + (dy / d) * a.r };
}
function circleBox(circle, box) {
  const c = Math.cos(-box.angle), s = Math.sin(-box.angle);
  let lx = (circle.x - box.x) * c - (circle.y - box.y) * s;
  let ly = (circle.x - box.x) * s + (circle.y - box.y) * c;
  const hw = box.w / 2, hh = box.h / 2;
  const qx = Math.max(-hw, Math.min(hw, lx)), qy = Math.max(-hh, Math.min(hh, ly));
  const dx = lx - qx, dy = ly - qy; const d2 = dx * dx + dy * dy;
  if (d2 > circle.r * circle.r) return null;
  let nlx, nly, pen;
  if (d2 > 0.0001) { const d = Math.sqrt(d2); nlx = dx / d; nly = dy / d; pen = circle.r - d; }
  else { // centre inside the box: push out the nearest face
    const px = hw - Math.abs(lx), py = hh - Math.abs(ly);
    if (px < py) { nlx = lx >= 0 ? 1 : -1; nly = 0; pen = px + circle.r; } else { nlx = 0; nly = ly >= 0 ? 1 : -1; pen = py + circle.r; }
  }
  const wc = Math.cos(box.angle), ws = Math.sin(box.angle);
  return { nx: nlx * wc - nly * ws, ny: nlx * ws + nly * wc, pen, px: box.x + qx * wc - qy * ws, py: box.y + qx * ws + qy * wc, flip: true };
}
function boxBox(a, b) {
  let best = null;
  for (const axis of [...axes(a), ...axes(b)]) {
    const da = axis.x * a.x + axis.y * a.y, db = axis.x * b.x + axis.y * b.y;
    const overlap = radiusOn(a, axis) + radiusOn(b, axis) - Math.abs(db - da);
    if (overlap <= 0) return null;
    if (!best || overlap < best.pen) {
      const sign = db >= da ? 1 : -1;
      best = { nx: axis.x * sign, ny: axis.y * sign, pen: overlap };
    }
  }
  // Contact point: halfway between the two support points facing each
  // other, which puts the impulse on the touching faces, not the centres.
  // Contact point: the centre of the two bounding boxes' overlap. A flat
  // face resting on another gets its impulse through the face centre, so
  // a settled stack feels no phantom corner torque.
  const bb = (q) => { const cs = corners(q); return { x0: Math.min(...cs.map((p) => p.x)), x1: Math.max(...cs.map((p) => p.x)), y0: Math.min(...cs.map((p) => p.y)), y1: Math.max(...cs.map((p) => p.y)) }; };
  const A = bb(a), B = bb(b);
  best.px = (Math.max(A.x0, B.x0) + Math.min(A.x1, B.x1)) / 2;
  best.py = (Math.max(A.y0, B.y0) + Math.min(A.y1, B.y1)) / 2;
  return best;
}
export function findContact(a, b) {
  const all = findContacts(a, b);
  return all.length ? all[0] : null;
}

// All contacts between a pair. Box on box gets two points, at the ends
// of the overlap along the tangent, so a plank resting on a post is
// held at both ends of the touching faces instead of seesawing on one.
export function findContacts(a, b) {
  if (a.shape === 'circle' && b.shape === 'circle') { const c = circleCircle(a, b); return c ? [c] : []; }
  if (a.shape === 'circle' && b.shape === 'box') { const c = circleBox(a, b); if (c) { c.nx *= -1; c.ny *= -1; } return c ? [c] : []; }
  if (a.shape === 'box' && b.shape === 'circle') { const c = circleBox(b, a); return c ? [c] : []; }
  const c = boxBox(a, b);
  if (!c) return [];
  const tx = -c.ny, ty = c.nx;
  const proj = (q) => { const cs = corners(q).map((p) => p.x * tx + p.y * ty); return [Math.min(...cs), Math.max(...cs)]; };
  const [a0, a1] = proj(a), [b0, b1] = proj(b);
  const lo = Math.max(a0, b0), hi = Math.min(a1, b1);
  const half = Math.max(0, (hi - lo) / 2);
  if (half < 3) return [c];
  const off = half * 0.82;
  const mid = { x: c.px, y: c.py };
  return [
    { ...c, pen: c.pen / 2, px: mid.x - tx * off, py: mid.y - ty * off },
    { ...c, pen: c.pen / 2, px: mid.x + tx * off, py: mid.y + ty * off },
  ];
}

export function supportPoint(b, nx, ny, other) {
  if (b.shape === 'circle') return { x: b.x + nx * b.r, y: b.y + ny * b.r };
  const cs = corners(b);
  let bd = -Infinity;
  for (const p of cs) { const d = p.x * nx + p.y * ny; if (d > bd) bd = d; }
  // Among the corners on the support face, take the one nearest the other
  // body's centre: a wide static body's far corner is not the contact.
  let best = null, bestDist = Infinity;
  for (const p of cs) {
    if (p.x * nx + p.y * ny < bd - 0.5) continue;
    const dist = other ? (p.x - other.x) ** 2 + (p.y - other.y) ** 2 : 0;
    if (dist < bestDist) { bestDist = dist; best = p; }
  }
  return best;
}

// One physics step over the body list, with spring constraints applied.
export function stepWorld(bodies, springs, dt, gravityScale = 1) {
  const sub = PHYSICS.substeps; const h = dt / sub;
  for (let s = 0; s < sub; s++) {
    for (const b of bodies) {
      if (b.invMass === 0) continue;
      const g = PHYSICS.gravity * gravityScale * (b.isBalloon ? 0.16 : 1);
      b.vy += g * h;
      const drag = Math.max(0, 1 - PHYSICS.airDrag * h * (b.isBalloon ? 5 : 1));
      b.vx *= drag; b.vy *= drag; b.av *= Math.max(0, 1 - 0.4 * h);
      b.x += b.vx * h; b.y += b.vy * h; b.angle += b.av * h;
    }
    for (const sp of springs) applySpring(sp);
    // Settling: a slow body in a stack gets heavily damped so towers
    // stand instead of jittering themselves apart.
    for (const b of bodies) {
      if (b.invMass === 0) continue;
      const sp2 = b.vx * b.vx + b.vy * b.vy;
      if (sp2 < 180 && Math.abs(b.av) < 0.4) {
        b.sleepy = (b.sleepy || 0) + 1;
        if (b.sleepy > 12) { b.vx *= 0.82; b.vy *= 0.9; b.av *= 0.7; }
      } else b.sleepy = 0;
    }
    for (let it = 0; it < PHYSICS.iterations; it++) {
      for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i], b = bodies[j];
        if (a.invMass === 0 && b.invMass === 0) continue;
        for (const c of findContacts(a, b)) resolve(a, b, c);
      }
    }
  }
}

// A spring is a soft distance constraint: project the two bodies toward
// the rest length and bleed off relative velocity along the spring axis.
// Positional projection stays stable where a force spring tears apart.
function applySpring(sp) {
  const { a, b, rest, stiff } = sp;
  const dx = b.x - a.x, dy = b.y - a.y; const d = Math.hypot(dx, dy) || 1;
  const totalInv = a.invMass + b.invMass; if (!totalInv) return;
  const nx = dx / d, ny = dy / d;
  const corr = (d - rest) * Math.min(1, stiff * 0.22);
  a.x += nx * corr * (a.invMass / totalInv); a.y += ny * corr * (a.invMass / totalInv);
  b.x -= nx * corr * (b.invMass / totalInv); b.y -= ny * corr * (b.invMass / totalInv);
  const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  const dampAmt = rel * 0.08;
  a.vx += nx * dampAmt * (a.invMass / totalInv) * 2; a.vy += ny * dampAmt * (a.invMass / totalInv) * 2;
  b.vx -= nx * dampAmt * (b.invMass / totalInv) * 2; b.vy -= ny * dampAmt * (b.invMass / totalInv) * 2;
}

function resolve(a, b, c) {
  const rax = c.px - a.x, ray = c.py - a.y, rbx = c.px - b.x, rby = c.py - b.y;
  const vax = a.vx - a.av * ray, vay = a.vy + a.av * rax;
  const vbx = b.vx - b.av * rby, vby = b.vy + b.av * rbx;
  const rvx = vbx - vax, rvy = vby - vay;
  const velN = rvx * c.nx + rvy * c.ny;
  const raCn = rax * c.ny - ray * c.nx, rbCn = rbx * c.ny - rby * c.nx;
  const massN = a.invMass + b.invMass + a.invInertia * raCn * raCn + b.invInertia * rbCn * rbCn;
  if (massN === 0) return;
  // Positional correction, split by inverse mass.
  const corr = Math.max(c.pen - 0.4, 0) * 0.65 / (a.invMass + b.invMass || 1);
  a.x -= c.nx * corr * a.invMass; a.y -= c.ny * corr * a.invMass;
  b.x += c.nx * corr * b.invMass; b.y += c.ny * corr * b.invMass;
  if (velN > 0) return;
  const rest = Math.abs(velN) > 55 ? Math.max(a.restitution, b.restitution) : 0;
  const jimp = (-(1 + rest) * velN) / massN;
  applyImpulse(a, b, c.nx * jimp, c.ny * jimp, rax, ray, rbx, rby);
  // Friction along the tangent.
  const tx = -c.ny, ty = c.nx;
  const velT = rvx * tx + rvy * ty;
  const raCt = rax * ty - ray * tx, rbCt = rbx * ty - rby * tx;
  const massT = a.invMass + b.invMass + a.invInertia * raCt * raCt + b.invInertia * rbCt * rbCt;
  let jt = -velT / (massT || 1);
  const mu = Math.sqrt(a.friction * b.friction);
  jt = Math.max(-jimp * mu, Math.min(jimp * mu, jt));
  applyImpulse(a, b, tx * jt, ty * jt, rax, ray, rbx, rby);
  if (Math.abs(velN) > 130) { a.hitFlash = 1; b.hitFlash = 1; }
}
function applyImpulse(a, b, ix, iy, rax, ray, rbx, rby) {
  a.vx -= ix * a.invMass; a.vy -= iy * a.invMass; a.av -= a.invInertia * (rax * iy - ray * ix);
  b.vx += ix * b.invMass; b.vy += iy * b.invMass; b.av += b.invInertia * (rbx * iy - rby * ix);
}

// Radial blast: push every body away from (x, y), spin included.
export function explode(bodies, x, y, power, radius) {
  for (const b of bodies) {
    if (b.invMass === 0) continue;
    const dx = b.x - x, dy = b.y - y; const d = Math.hypot(dx, dy);
    if (d > radius) continue;
    const fall = 1 - d / radius; const push = power * fall;
    const nx = d > 1 ? dx / d : 0, ny = d > 1 ? dy / d : -1;
    b.vx += nx * push; b.vy += ny * push - 120 * fall;
    b.av += (Math.random() - 0.5) * 9 * fall;
    b.hitFlash = 1;
  }
}
