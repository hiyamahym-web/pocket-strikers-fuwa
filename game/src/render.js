// Canvas rendering: striped pitch, line markings, goals, players with
// numbers, the ball, and little touches (drop shadows, a ring under the
// player you control, a stamina arc while sprinting).

import { PITCH, GOAL_MOUTH, GOAL_W, CENTER, TEAMS, VIEW_W, VIEW_H } from './config.js';

export function drawPitch(ctx) {
  // Surround: dark apron, then mowing stripes across the grass.
  ctx.fillStyle = '#2c6e3f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const stripes = 12;
  const sw = PITCH.w / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3d9950' : '#359147';
    ctx.fillRect(PITCH.x + i * sw, PITCH.y, sw, PITCH.h);
  }
  ctx.fillStyle = '#2f7a44';
  ctx.fillRect(0, 0, VIEW_W, PITCH.y - 6);
  ctx.fillRect(0, PITCH.y + PITCH.h + 6, VIEW_W, VIEW_H - PITCH.y - PITCH.h);

  // Markings.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath(); ctx.moveTo(CENTER.x, PITCH.y); ctx.lineTo(CENTER.x, PITCH.y + PITCH.h); ctx.stroke();
  ctx.beginPath(); ctx.arc(CENTER.x, CENTER.y, 62, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(CENTER.x, CENTER.y, 4, 0, Math.PI * 2); ctx.fill();

  for (const side of [-1, 1]) {
    const gx = side < 0 ? PITCH.x : PITCH.x + PITCH.w;
    const inward = -side;
    // Penalty box and six-yard box.
    ctx.strokeRect(Math.min(gx, gx + inward * 118), PITCH.y + PITCH.h / 2 - 108, 118, 216);
    ctx.strokeRect(Math.min(gx, gx + inward * 48), PITCH.y + PITCH.h / 2 - 54, 48, 108);
    // Goal frame + net.
    const netX = side < 0 ? gx - GOAL_W : gx;
    ctx.fillStyle = 'rgba(240,248,255,0.85)';
    ctx.fillRect(netX, CENTER.y - GOAL_MOUTH / 2, GOAL_W, GOAL_MOUTH);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
    ctx.strokeRect(netX, CENTER.y - GOAL_MOUTH / 2, GOAL_W, GOAL_MOUTH);
    ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 3;
  }
}

function drawPlayer(ctx, p, isControlled) {
  const team = TEAMS[p.team];
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 11, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
  if (isControlled) {
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, 19, 0, Math.PI * 2); ctx.stroke();
    // Little arrow showing facing.
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(p.x + p.face.x * 24, p.y + p.face.y * 24, 4, 0, Math.PI * 2); ctx.fill();
  }
  // Body: shirt circle with a darker band, shorts hint at the bottom.
  ctx.fillStyle = team.shirt;
  ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = team.shirtDark;
  ctx.beginPath(); ctx.arc(p.x, p.y, 13, Math.PI * 0.15, Math.PI * 0.85); ctx.lineTo(p.x, p.y); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, Math.PI * 2); ctx.stroke();
  // Head.
  ctx.fillStyle = p.role === 'gk' ? '#ffd94d' : '#f6c89f';
  ctx.beginPath(); ctx.arc(p.x, p.y - 3, 6.5, 0, Math.PI * 2); ctx.fill();
  // Number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 6);
}

function drawBall(ctx, ball) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(ball.x, ball.y + 6, 8, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(ball.x, ball.y, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#22252a';
  ctx.beginPath(); ctx.arc(ball.x, ball.y, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ball.x - 4, ball.y - 3, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ball.x + 4, ball.y + 3, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(ball.x, ball.y, 7, 0, Math.PI * 2); ctx.stroke();
}

export function render(ctx, world) {
  drawPitch(ctx);
  const sorted = [...world.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, p === world.controlled);
  drawBall(ctx, world.ball);
}
