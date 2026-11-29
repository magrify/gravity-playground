// Gravity Playground rendering: sky, yard, materials with texture,
// springs, particles, drag aim line and force flashes. Canvas only.

import { PALETTE, VIEW } from './config.js';

export function drawScene(ctx, state) {
  const { bodies, springs, particles } = state;
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, PALETTE.skyTop); grad.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawBackdrop(ctx, state.time);
  for (const sp of springs) drawSpring(ctx, sp);
  for (const b of bodies) drawBody(ctx, b);
  drawParticles(ctx, particles);
  if (state.dragBody && state.mouse) drawDragLine(ctx, state);
  if (state.messageUntil > state.time) drawBanner(ctx, state);
}

function drawBackdrop(ctx, t) {
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 40; i++) {
    const x = (i * 173) % VIEW.width, y = (i * 97) % 300;
    ctx.globalAlpha = 0.25 + 0.2 * Math.sin(t * 0.7 + i);
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  // Distant hills.
  ctx.fillStyle = '#243d55';
  ctx.beginPath(); ctx.moveTo(0, VIEW.groundY);
  for (let x = 0; x <= VIEW.width; x += 80) ctx.lineTo(x, VIEW.groundY - 90 - 40 * Math.sin(x * 0.006 + 1.2));
  ctx.lineTo(VIEW.width, VIEW.groundY); ctx.closePath(); ctx.fill();
}

function drawSpring(ctx, sp) {
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.beginPath();
  const dx = sp.b.x - sp.a.x, dy = sp.b.y - sp.a.y; const n = 7;
  ctx.moveTo(sp.a.x, sp.a.y);
  for (let i = 1; i < n; i++) {
    const f = i / n, off = (i % 2 ? 8 : -8);
    ctx.lineTo(sp.a.x + dx * f - (dy * off) / 60, sp.a.y + dy * f + (dx * off) / 60);
  }
  ctx.lineTo(sp.b.x, sp.b.y); ctx.stroke();
}

export function drawBody(ctx, b) {
  ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.angle);
  const flash = b.hitFlash > 0 ? b.hitFlash : 0;
  if (b.shape === 'circle') {
    ctx.beginPath(); ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fillStyle = b.isBomb ? '#22252b' : b.fill; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = flash ? '#ffffff' : b.edge; ctx.stroke();
    if (b.isBomb) {
      ctx.fillStyle = '#ff7a6b'; ctx.beginPath(); ctx.arc(0, 0, b.r * 0.42, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(0, -b.r); ctx.quadraticCurveTo(8, -b.r - 10, 14, -b.r - 8); ctx.stroke();
    } else if (b.isBalloon) {
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.arc(-b.r * 0.3, -b.r * 0.3, b.r * 0.28, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = b.edge; ctx.beginPath(); ctx.moveTo(0, b.r); ctx.lineTo(0, b.r + 12); ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(b.r, 0); ctx.stroke();
    }
  } else {
    const w = b.w, h = b.h;
    ctx.fillStyle = b.isGround ? PALETTE.ground : b.fill;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.lineWidth = b.isStatic ? 2 : 3; ctx.strokeStyle = flash ? '#ffffff' : (b.isGround ? PALETTE.groundEdge : b.edge);
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    if (!b.isStatic && !b.isGround) drawGrain(ctx, b);
    if (b.isGround) { ctx.fillStyle = PALETTE.groundEdge; ctx.fillRect(-w / 2, -h / 2, w, 6); }
  }
  ctx.restore();
  if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - 0.06);
}

function drawGrain(ctx, b) {
  ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = 1.5; ctx.beginPath();
  const step = 18;
  for (let x = -b.w / 2 + step; x < b.w / 2; x += step) { ctx.moveTo(x, -b.h / 2 + 3); ctx.lineTo(x, b.h / 2 - 3); }
  ctx.stroke();
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawDragLine(ctx, state) {
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.moveTo(state.dragBody.x, state.dragBody.y); ctx.lineTo(state.mouse.x, state.mouse.y); ctx.stroke();
  ctx.setLineDash([]);
}

function drawBanner(ctx, state) {
  ctx.fillStyle = 'rgba(10,20,34,0.82)';
  const text = state.message; ctx.font = 'bold 30px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 48;
  ctx.beginPath(); ctx.roundRect((VIEW.width - w) / 2, 148, w, 56, 12); ctx.fill();
  ctx.fillStyle = PALETTE.accent; ctx.textAlign = 'center'; ctx.fillText(text, VIEW.width / 2, 186);
}
