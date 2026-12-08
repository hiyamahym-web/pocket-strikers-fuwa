// Pocket Strikers — game flow: title screen, live match, goal freeze,
// full time. Owns the HUD (scoreboard, clock, stamina bar, banners) and
// the overlays; the World does the football.

import { World } from './world.js';
import { Input } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { makeRng, seedFromQuery } from './random.js';
import { TEAMS, HINTS, MATCH_SECONDS } from './config.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);

const el = {
  scoreYou: document.getElementById('score-you'),
  scoreCpu: document.getElementById('score-cpu'),
  clock: document.getElementById('clock'),
  stamina: document.getElementById('stamina-fill'),
  banner: document.getElementById('banner'),
  msg: document.getElementById('msg'),
  title: document.getElementById('title-screen'),
  end: document.getElementById('end-screen'),
  endTitle: document.getElementById('end-title'),
  endDetail: document.getElementById('end-detail'),
};

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const world = new World(makeRng(seedFromQuery(location.search)));

let state = 'title'; // title | play | goal | end
let goalTimer = 0;
let frozen = false;  // staged screenshot: render but never simulate

function syncHud() {
  el.scoreYou.textContent = String(world.score.you);
  el.scoreCpu.textContent = String(world.score.cpu);
  el.clock.textContent = world.clockText();
  const st = world.controlled ? world.controlled.stamina : 100;
  el.stamina.style.width = `${Math.round(st)}%`;
  el.stamina.style.background = st <= 25 ? '#e2543e' : '#ffd94d';
}

function showBanner(text, colour) {
  el.banner.textContent = text;
  el.banner.style.color = colour || '#ffffff';
  el.banner.classList.remove('hidden');
}
function hideBanner() { el.banner.classList.add('hidden'); }

function startMatch() {
  world.score.you = 0; world.score.cpu = 0;
  world.shots.you = 0; world.shots.cpu = 0;
  world.time = 0; world.lastGoal = null;
  world.kickoff();
  state = 'play';
  el.title.classList.add('hidden');
  el.end.classList.add('hidden');
  hideBanner();
  el.msg.textContent = HINTS.join('  •  ');
}

function endMatch() {
  state = 'end';
  const { you, cpu } = world.score;
  el.endTitle.textContent = you > cpu ? 'You win! 🏆' : you < cpu ? 'Robo United win' : 'Honours even — a draw';
  el.endDetail.textContent =
    `${TEAMS.you.fullName} ${you} – ${cpu} ${TEAMS.cpu.fullName} • Shots: ${world.shots.you} – ${world.shots.cpu}`;
  el.end.classList.remove('hidden');
  hideBanner();
}

document.getElementById('start-btn').addEventListener('click', startMatch);
document.getElementById('again-btn').addEventListener('click', startMatch);
window.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && state !== 'play' && state !== 'goal') startMatch();
});

// --- screenshot staging ---
if (shotName) {
  frozen = true;
  if (shotName === 'start') {
    state = 'title';
  } else if (shotName === 'play') {
    stageShot(world, 'play');
    state = 'play';
    el.title.classList.add('hidden');
    el.msg.textContent = HINTS.join('  •  ');
  } else if (shotName === 'goal') {
    stageShot(world, 'goal');
    state = 'play';
    el.title.classList.add('hidden');
    showBanner('GOAL! ⚽ Fuwa FC scores!', '#ffd94d');
  } else if (shotName === 'end') {
    stageShot(world, 'end');
    el.title.classList.add('hidden');
    endMatch();
  }
  syncHud();
}

let lastTs = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.033, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;
  if (!frozen && state === 'play') {
    const control = {
      move: input.moveVector(),
      sprint: input.sprint,
      pass: input.takePass(),
      shoot: input.takeShoot(),
      click: input.takeClick(),
    };
    world.update(dt, control);
    for (const ev of world.events) {
      if (ev.type === 'goal') {
        state = 'goal';
        goalTimer = 2.4;
        showBanner(ev.team === 'you' ? 'GOAL! ⚽ Fuwa FC scores!' : 'Goal — Robo United scores', ev.team === 'you' ? '#ffd94d' : '#bcd3ff');
      } else if (ev.type === 'fulltime') {
        endMatch();
      }
    }
    syncHud();
  } else if (!frozen && state === 'goal') {
    goalTimer -= dt;
    if (goalTimer <= 0) {
      hideBanner();
      if (world.time >= MATCH_SECONDS) endMatch();
      else { world.kickoff(); state = 'play'; }
    }
  }
  render(ctx, world);
}
requestAnimationFrame(frame);
syncHud();
