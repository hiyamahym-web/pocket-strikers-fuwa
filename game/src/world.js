// World simulation: players, ball, possession, AI, goals and the clock.
// The renderer only reads this state; main.js feeds it input and watches
// for goal / full-time events.

import { PITCH, GOAL_MOUTH, CENTER, TEAMS, SPEED, STAMINA, FORMATION, MATCH_SECONDS, CLOCK_SCALE } from './config.js';

const PLAYER_R = 13;
const BALL_R = 7;

function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

export class World {
  constructor(rng) {
    this.rng = rng;
    this.players = [];
    this.ball = { x: CENTER.x, y: CENTER.y, vx: 0, vy: 0, owner: null };
    this.score = { you: 0, cpu: 0 };
    this.shots = { you: 0, cpu: 0 };
    this.time = 0;
    this.events = [];
    this.lastGoal = null;
    this.controlled = null;
    this.buildTeams();
    this.kickoff();
  }

  buildTeams() {
    this.players = [];
    for (const teamKey of ['you', 'cpu']) {
      const dir = TEAMS[teamKey].attackDir; // you defend left, cpu defend right... mirrored below
      for (const f of FORMATION) {
        // Formation fractions are measured from the team's own goal.
        const fx = teamKey === 'you' ? f.fx : 1 - f.fx;
        const p = {
          team: teamKey, role: f.role, num: f.num,
          x: PITCH.x + fx * PITCH.w, y: PITCH.y + f.fy * PITCH.h,
          vx: 0, vy: 0, face: { x: dir, y: 0 },
          home: { x: PITCH.x + fx * PITCH.w, y: PITCH.y + f.fy * PITCH.h },
          stamina: STAMINA.max, stealCd: 0, kickCd: 0, holdTime: 0,
        };
        this.players.push(p);
      }
    }
  }

  kickoff() {
    for (const p of this.players) {
      p.x = p.home.x; p.y = p.home.y; p.vx = 0; p.vy = 0;
      p.face = { x: TEAMS[p.team].attackDir, y: 0 };
      p.stealCd = 0; p.kickCd = 0; p.holdTime = 0;
    }
    this.ball.x = CENTER.x; this.ball.y = CENTER.y;
    this.ball.vx = 0; this.ball.vy = 0; this.ball.owner = null;
    this.pickControlled();
  }

  goalX(teamKey) {
    // The goal this team attacks.
    return TEAMS[teamKey].attackDir > 0 ? PITCH.x + PITCH.w : PITCH.x;
  }
  ownGoalX(teamKey) { return this.goalX(teamKey === 'you' ? 'cpu' : 'you'); }

  pickControlled() {
    let best = null, bestD = Infinity;
    for (const p of this.players) {
      if (p.team !== 'you' || p.role === 'gk') continue;
      const d = dist(p, this.ball);
      if (d < bestD) { bestD = d; best = p; }
    }
    this.controlled = best;
  }

  kickBall(kicker, dx, dy, power, isShot) {
    const len = Math.hypot(dx, dy) || 1;
    this.ball.owner = null;
    this.ball.vx = (dx / len) * power;
    this.ball.vy = (dy / len) * power;
    kicker.kickCd = 0.35;
    kicker.holdTime = 0;
    if (isShot) this.shots[kicker.team] += 1;
  }

  bestPassTarget(kicker, preferDir) {
    let best = null, bestScore = -Infinity;
    for (const mate of this.players) {
      if (mate.team !== kicker.team || mate === kicker || mate.role === 'gk') continue;
      const dx = mate.x - kicker.x, dy = mate.y - kicker.y;
      const d = Math.hypot(dx, dy) || 1;
      let score = -d * 0.4 + TEAMS[kicker.team].attackDir * dx * 0.8; // forward passes score higher
      if (preferDir) score += ((dx / d) * preferDir.x + (dy / d) * preferDir.y) * 160;
      if (score > bestScore) { bestScore = score; best = mate; }
    }
    return best;
  }

  doPass(kicker, preferDir) {
    const target = this.bestPassTarget(kicker, preferDir);
    if (!target) return;
    // Lead the receiver a little so the pass meets their run.
    this.kickBall(kicker, (target.x + target.vx * 0.25) - kicker.x, (target.y + target.vy * 0.25) - kicker.y, SPEED.passPower, false);
  }

  doShoot(kicker, aimY) {
    const gx = this.goalX(kicker.team);
    const gy = aimY !== undefined ? aimY : CENTER.y + (this.rng() - 0.5) * (GOAL_MOUTH - 30);
    this.kickBall(kicker, gx - kicker.x, gy - kicker.y, SPEED.shootPower, true);
  }

  moveToward(p, tx, ty, speed, dt) {
    const dx = tx - p.x, dy = ty - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 3) { p.vx = 0; p.vy = 0; return; }
    p.vx = (dx / d) * speed; p.vy = (dy / d) * speed;
    p.face = { x: dx / d, y: dy / d };
  }

  integrate(p, dt) {
    p.x = clamp(p.x + p.vx * dt, PITCH.x - 14, PITCH.x + PITCH.w + 14);
    p.y = clamp(p.y + p.vy * dt, PITCH.y - 10, PITCH.y + PITCH.h + 10);
    if (p.role === 'gk') { // keepers stay near their line
      const gx = this.ownGoalX(p.team);
      p.x = clamp(p.x, Math.min(gx - 8, gx + 30), Math.max(gx - 8, gx + 30));
    }
  }

  update(dt, control) {
    this.events = [];
    this.time += dt;
    if (this.time >= MATCH_SECONDS) { this.events.push({ type: 'fulltime' }); return; }
    const ball = this.ball;

    for (const p of this.players) { p.stealCd = Math.max(0, p.stealCd - dt); p.kickCd = Math.max(0, p.kickCd - dt); }

    // --- decide every player's movement ---
    for (const p of this.players) {
      if (p.role === 'gk') this.updateGk(p, dt);
      else if (p === this.controlled) this.updateControlled(p, dt, control);
      else if (ball.owner === p) this.updateCarrierAi(p, dt);
      else this.updateOffBallAi(p, dt);
    }
    for (const p of this.players) this.integrate(p, dt);
    this.separatePlayers();
    this.pickControlled();

    // --- ball ---
    if (ball.owner) {
      const o = ball.owner;
      o.holdTime += dt;
      const tx = o.x + o.face.x * 17, ty = o.y + o.face.y * 17;
      ball.x += (tx - ball.x) * Math.min(1, dt * 20);
      ball.y += (ty - ball.y) * Math.min(1, dt * 20);
      ball.vx = 0; ball.vy = 0;
      this.tryTackle(dt);
    } else {
      ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      const drag = Math.exp(-1.15 * dt);
      ball.vx *= drag; ball.vy *= drag;
      this.bounceWalls();
      this.tryPickup();
      if (this.checkGoal()) return;
    }
  }

  updateControlled(p, dt, control) {
    let mv = control.move;
    if (control.click && (mv.x === 0 && mv.y === 0)) {
      // Click-to-move: run to the clicked spot; if we carry the ball, pass toward it instead.
      if (this.ball.owner === p) { this.kickBall(p, control.click.x - p.x, control.click.y - p.y, SPEED.passPower, false); return; }
      const dx = control.click.x - p.x, dy = control.click.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d > 6) mv = { x: dx / d, y: dy / d };
    }
    const wantSprint = control.sprint && (mv.x !== 0 || mv.y !== 0);
    const canSprint = p.stamina > STAMINA.tiredBelow;
    const speed = wantSprint && canSprint ? SPEED.sprint : SPEED.player;
    if (wantSprint && canSprint) p.stamina = Math.max(0, p.stamina - STAMINA.sprintDrain * dt);
    else p.stamina = Math.min(STAMINA.max, p.stamina + STAMINA.regen * dt);
    p.vx = mv.x * speed; p.vy = mv.y * speed;
    if (mv.x !== 0 || mv.y !== 0) p.face = { x: mv.x, y: mv.y };

    if (this.ball.owner === p) {
      if (control.shoot) {
        const gy = CENTER.y + mv.y * (GOAL_MOUTH / 2 - 12);
        this.doShoot(p, mv.y !== 0 ? gy : undefined);
      } else if (control.pass) {
        this.doPass(p, mv.x !== 0 || mv.y !== 0 ? mv : p.face);
      }
    }
  }

  updateCarrierAi(p, dt) {
    // CPU carrier: dribble at the goal, shoot in range, pass under pressure.
    const gx = this.goalX(p.team);
    const distGoal = Math.abs(gx - p.x);
    const pressured = this.players.some(q => q.team !== p.team && q.role !== 'gk' && dist(q, p) < 46);
    if (distGoal < 235) { this.doShoot(p); return; }
    if (pressured && p.holdTime > 0.5 && this.rng() < dt * 1.6) { this.doPass(p, null); return; }
    const wobble = Math.sin(this.time * 1.7 + p.num) * 60;
    this.moveToward(p, gx, CENTER.y + wobble, SPEED.cpu, dt);
  }

  updateOffBallAi(p, dt) {
    const ball = this.ball;
    const myTeamBall = ball.owner && ball.owner.team === p.team;
    const loose = !ball.owner;
    // The nearest outfielder of the defending team presses the ball.
    let presser = null, bestD = Infinity;
    for (const q of this.players) {
      if (q.team !== p.team || q.role === 'gk' || q === this.controlled) continue;
      const d = dist(q, ball);
      if (d < bestD) { bestD = d; presser = q; }
    }
    const shouldChase = loose || !myTeamBall;
    if (shouldChase && p === presser) {
      const speed = p.team === 'cpu' ? SPEED.cpuSprint : SPEED.player;
      this.moveToward(p, ball.x, ball.y, speed, dt);
      return;
    }
    // Otherwise hold a home position shifted toward the ball.
    const shiftX = (ball.x - CENTER.x) * (p.role === 'df' ? 0.16 : 0.3);
    const shiftY = (ball.y - CENTER.y) * 0.22;
    this.moveToward(p, p.home.x + shiftX, p.home.y + shiftY, SPEED.player * 0.72, dt);
  }

  updateGk(p, dt) {
    const ball = this.ball;
    const gx = this.ownGoalX(p.team);
    const lineX = gx + (TEAMS[p.team].attackDir) * 24;
    if (ball.owner === p) { // keeper in hand: clear it upfield right away
      this.kickBall(p, TEAMS[p.team].attackDir * 300, (this.rng() - 0.5) * 260, SPEED.clearPower, false);
      return;
    }
    const ty = clamp(ball.y, CENTER.y - GOAL_MOUTH / 2 - 6, CENTER.y + GOAL_MOUTH / 2 + 6);
    this.moveToward(p, lineX, ty, SPEED.gk, dt);
  }

  tryPickup() {
    const ball = this.ball;
    const speed = Math.hypot(ball.vx, ball.vy);
    for (const p of this.players) {
      if (p.stealCd > 0 || p.kickCd > 0) continue;
      if (dist(p, ball) > PLAYER_R + BALL_R + 2) continue;
      if (p.role === 'gk' && speed > 180) {
        // Keeper save: catch most, parry the rest back into play.
        if (this.rng() < 0.72) { ball.owner = p; ball.vx = 0; ball.vy = 0; }
        else { ball.vx = -ball.vx * 0.45; ball.vy += (this.rng() - 0.5) * 160; p.stealCd = 0.5; }
        return;
      }
      if (speed < 320) { ball.owner = p; ball.vx = 0; ball.vy = 0; return; }
    }
  }

  tryTackle(dt) {
    const carrier = this.ball.owner;
    if (!carrier || carrier.role === 'gk') return;
    for (const p of this.players) {
      if (p.team === carrier.team || p.role === 'gk' || p.stealCd > 0) continue;
      if (dist(p, carrier) > PLAYER_R + BALL_R + 3) continue;
      const rate = p === this.controlled ? 3.0 : 2.1;
      if (this.rng() < dt * rate) {
        this.ball.owner = p;
        carrier.stealCd = 0.9;
        p.stealCd = 0.45;
        p.holdTime = 0;
        return;
      }
    }
  }

  bounceWalls() {
    const ball = this.ball;
    const inMouthY = Math.abs(ball.y - CENTER.y) < GOAL_MOUTH / 2;
    if (ball.y < PITCH.y + BALL_R) { ball.y = PITCH.y + BALL_R; ball.vy = Math.abs(ball.vy); }
    if (ball.y > PITCH.y + PITCH.h - BALL_R) { ball.y = PITCH.y + PITCH.h - BALL_R; ball.vy = -Math.abs(ball.vy); }
    if (!inMouthY) {
      if (ball.x < PITCH.x + BALL_R) { ball.x = PITCH.x + BALL_R; ball.vx = Math.abs(ball.vx); }
      if (ball.x > PITCH.x + PITCH.w - BALL_R) { ball.x = PITCH.x + PITCH.w - BALL_R; ball.vx = -Math.abs(ball.vx); }
    } else {
      // Inside the goal mouth the ball can travel into the net box.
      if (ball.x < PITCH.x - 16 || ball.x > PITCH.x + PITCH.w + 16) {
        ball.vx *= 0.6;
        if (ball.y < CENTER.y - GOAL_MOUTH / 2 + BALL_R) ball.vy = Math.abs(ball.vy);
        if (ball.y > CENTER.y + GOAL_MOUTH / 2 - BALL_R) ball.vy = -Math.abs(ball.vy);
      }
    }
  }

  checkGoal() {
    const ball = this.ball;
    const inMouthY = Math.abs(ball.y - CENTER.y) < GOAL_MOUTH / 2;
    if (!inMouthY) return false;
    if (ball.x < PITCH.x - 8) { this.onGoal('cpu'); return true; }
    if (ball.x > PITCH.x + PITCH.w + 8) { this.onGoal('you'); return true; }
    return false;
  }

  onGoal(team) {
    this.score[team] += 1;
    this.lastGoal = team;
    this.events.push({ type: 'goal', team });
  }

  separatePlayers() {
    const ps = this.players;
    for (let i = 0; i < ps.length; i++) {
      for (let j = i + 1; j < ps.length; j++) {
        const a = ps[i], b = ps[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d > 0 && d < PLAYER_R * 2 - 2) {
          const push = (PLAYER_R * 2 - 2 - d) / 2;
          const nx = dx / d, ny = dy / d;
          a.x -= nx * push; a.y -= ny * push;
          b.x += nx * push; b.y += ny * push;
        }
      }
    }
  }

  clockText() {
    const matchSec = Math.min(90 * 60, Math.floor(this.time * CLOCK_SCALE));
    const m = Math.floor(matchSec / 60), s = matchSec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }
}
