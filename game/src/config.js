// Pocket Strikers — shared tuning constants for the mini soccer game.
// Everything the other modules need to agree on lives here: pitch geometry,
// team colours and names, match length, speeds and kick powers.

export const VIEW_W = 960;
export const VIEW_H = 600;

// Playable pitch rectangle inside the canvas (grass runs to the edges).
export const PITCH = { x: 56, y: 64, w: 848, h: 472 };
export const GOAL_W = 18;          // how far the goal box sticks out
export const GOAL_MOUTH = 128;     // opening height in the middle of each end
export const CENTER = { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2 };

export const MATCH_SECONDS = 120;  // real seconds; the clock shows a scaled 90:00
export const CLOCK_SCALE = 45;     // 120 real seconds -> 90 match minutes

export const TEAMS = {
  you: {
    key: 'you', name: 'FUWA', fullName: 'Fuwa FC',
    shirt: '#f27bab', shirtDark: '#d1558a', shorts: '#ffffff',
    attackDir: 1, // attacks the right-hand goal
  },
  cpu: {
    key: 'cpu', name: 'ROBO', fullName: 'Robo United',
    shirt: '#4a7dd6', shirtDark: '#33589c', shorts: '#20304d',
    attackDir: -1, // attacks the left-hand goal
  },
};

export const SPEED = {
  player: 168,
  sprint: 248,
  cpu: 156,
  cpuSprint: 216,
  gk: 190,
  passPower: 400,
  shootPower: 580,
  clearPower: 460,
};

export const STAMINA = {
  max: 100,
  sprintDrain: 26,  // per second while sprinting
  regen: 13,        // per second while not sprinting
  tiredBelow: 25,   // sprint has no effect under this
};

// Kickoff formation, as fractions of the pitch (x from own goal, y top..bottom).
// Roles: gk, df, mf, fw. The "you" team defends the left goal at kickoff.
export const FORMATION = [
  { role: 'gk', fx: 0.045, fy: 0.50, num: 1 },
  { role: 'df', fx: 0.26, fy: 0.50, num: 4 },
  { role: 'mf', fx: 0.38, fy: 0.24, num: 8 },
  { role: 'fw', fx: 0.44, fy: 0.72, num: 9 },
];

export const HINTS = [
  'Move: WASD / Arrow keys (or click a spot)',
  'Pass: J or click  •  Shoot: K / Space  •  Sprint: Shift (watch stamina)',
];
