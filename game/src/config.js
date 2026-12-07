// config.js — Riverside Strikers: constants, teams, and shared state.
// A 5-a-side arcade soccer game on a 1280x720 canvas. All files are plain
// classic scripts loaded in order; mutable match state lives in `S`
// (created by game.js) and every module reads it at call time.

// Canvas and pitch geometry.
var W = 1280;
var H = 720;
var PITCH = { x: 90, y: 92, w: 1100, h: 536 }; // playable grass
var GOAL = { half: 78, depth: 26, bar: 30 };   // mouth half-height, net depth, crossbar z
var MATCH_SECONDS = 120;
var BALL_R = 8;
var PLAYER_R = 13;

// Teams. Home attacks right, away attacks left. Colours are original kits.
var TEAMS = [
  { key: 'home', name: 'Riverside', short: 'RIV', shirt: '#2563eb', shorts: '#ffffff', sock: '#2563eb', attacks: 1 },
  { key: 'away', name: 'Harbor', short: 'HAR', shirt: '#dc2626', shorts: '#111827', sock: '#dc2626', attacks: -1 },
];

// Formation spots, in pitch fractions (0..1 across, 0..1 down), from the
// perspective of a team attacking right. Mirrored for the away side.
var FORMATION = [
  { role: 'GK', x: 0.045, y: 0.5, num: 1 },
  { role: 'DF', x: 0.22, y: 0.24, num: 2 },
  { role: 'DF', x: 0.22, y: 0.76, num: 3 },
  { role: 'MF', x: 0.46, y: 0.38, num: 8 },
  { role: 'FW', x: 0.62, y: 0.62, num: 9 },
];

var TUNE = {
  walkSpeed: 235,
  sprintSpeed: 335,
  aiSpeed: 0.93,        // AI runs a touch slower than the human player
  accel: 2600,
  friction: 0.92,       // per-frame ball drag factor at 60fps, scaled by dt
  ballStop: 12,
  passSpeed: 470,
  shootBase: 520,
  shootCharge: 420,     // extra speed at full charge
  shotHeight: 150,      // vz at full charge, gives the rising shot
  pickupDelay: 0.35,    // ball untouchable just after a pass or shot
  tackleTime: 0.28,     // seconds pressed against a carrier to steal
  tackleCooldown: 0.9,
  staminaDrain: 30,
  staminaRegen: 15,
  staminaRegenIdle: 24,
  goalPause: 2.6,       // celebration time before the next kickoff
  outPause: 1.4,        // pause after the ball leaves play
};

// Mutable match state, created by game.js.
var S = null;

// Small deterministic RNG (mulberry32) so staged screenshots repeat exactly.
function makeRng(seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function dist(ax, ay, bx, by) { var dx = bx - ax, dy = by - ay; return Math.sqrt(dx * dx + dy * dy); }
function angleTo(ax, ay, bx, by) { return Math.atan2(by - ay, bx - ax); }
