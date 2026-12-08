// Screenshot staging: ?shot=start|play|goal|end freezes a representative
// moment so the captures in shots.json always show the same honest scenes —
// a real title screen, live play, a goal celebration and the final whistle.

import { PITCH, CENTER } from './config.js';

function place(world, team, role, x, y) {
  const p = world.players.find(q => q.team === team && q.role === role);
  p.x = x; p.y = y; p.vx = 0; p.vy = 0;
  return p;
}

export function stageShot(world, name) {
  const midY = CENTER.y;
  if (name === 'play' || name === 'goal') {
    world.score.you = 1; world.score.cpu = 0;
    world.time = 46; // shows 34:30 on the scaled clock
    world.shots.you = 4; world.shots.cpu = 2;
    // Fuwa FC on the attack, right side of the pitch.
    place(world, 'you', 'gk', PITCH.x + 40, midY + 10);
    place(world, 'you', 'df', PITCH.x + 300, midY + 90);
    place(world, 'you', 'mf', PITCH.x + 500, midY - 120);
    const fw = place(world, 'you', 'fw', PITCH.x + 640, midY + 26);
    fw.face = { x: 1, y: 0.1 };
    place(world, 'cpu', 'gk', PITCH.x + PITCH.w - 40, midY - 16);
    place(world, 'cpu', 'df', PITCH.x + PITCH.w - 245, midY + 105);
    place(world, 'cpu', 'mf', PITCH.x + PITCH.w - 390, midY - 155);
    place(world, 'cpu', 'fw', PITCH.x + 470, midY + 150);
    fw.stamina = 62;
    world.controlled = fw;
    if (name === 'play') {
      world.ball.owner = fw;
      world.ball.x = fw.x + 17; world.ball.y = fw.y + 2;
    } else {
      // The shot has just gone in: ball in the net, scorer celebrating.
      world.score.you = 2;
      world.ball.owner = null;
      world.ball.x = PITCH.x + PITCH.w + 8; world.ball.y = midY - 8;
      world.ball.vx = 0; world.ball.vy = 0;
      world.lastGoal = 'you';
    }
  }
  if (name === 'end') {
    world.score.you = 2; world.score.cpu = 1;
    world.shots.you = 6; world.shots.cpu = 4;
    world.time = 120;
  }
}
