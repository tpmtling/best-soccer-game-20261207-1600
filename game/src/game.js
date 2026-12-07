// game.js — match state and the state machine: title, playing, goal,
// out-of-bounds, full time, paused. Kickoff resets, the clock, and the
// confetti that falls when a goal goes in.

function createState(seed) {
  var rng = makeRng(seed || 7);
  return {
    ctx: null,
    rng: rng,
    crowd: makeCrowd(seed || 7),
    players: makeTeams(),
    ball: { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2, vx: 0, vy: 0, vz: 0, z: 0, owner: null, target: null, lastTouch: null, freeTimer: 0 },
    controlled: null,
    phase: 'title', // title | playing | goal | out | fulltime | paused
    phaseT: 0,
    score: [0, 0],
    clock: MATCH_SECONDS,
    excite: 0.15,
    goalTeam: 0,
    outTeam: 0,
    outSpot: { x: 0, y: 0 },
    confetti: [],
    pausedFrom: null,
  };
}

// Back to formation for a kickoff; conceding team gets the ball.
function resetPositions(kickoffTeam) {
  for (var i = 0; i < S.players.length; i++) {
    var p = S.players[i];
    var fx = TEAMS[p.team].attacks === 1 ? FORMATION[i % 5].x : 1 - FORMATION[i % 5].x;
    p.x = PITCH.x + fx * PITCH.w;
    p.y = PITCH.y + FORMATION[i % 5].y * PITCH.h;
    p.vx = 0; p.vy = 0;
    p.face = p.team === 0 ? 0 : Math.PI;
    p.tackleT = 0; p.tackleCd = 0; p.shootCd = 0;
    p.home = { x: p.x, y: p.y };
    if (p.role === 'FW' && p.team === kickoffTeam) {
      p.x = PITCH.x + PITCH.w / 2 + (p.team === 0 ? -24 : 24);
      p.y = PITCH.y + PITCH.h / 2;
    }
  }
  var kicker = null;
  for (var j = 0; j < S.players.length; j++) {
    if (S.players[j].team === kickoffTeam && S.players[j].role === 'FW') kicker = S.players[j];
  }
  S.ball.x = PITCH.x + PITCH.w / 2;
  S.ball.y = PITCH.y + PITCH.h / 2;
  S.ball.vx = 0; S.ball.vy = 0; S.ball.vz = 0; S.ball.z = 0;
  S.ball.target = null; S.ball.freeTimer = 0;
  S.ball.lastTouch = kicker;
  attachBallTo(kicker);
  S.confetti = [];
  refreshControl();
}

function onGoal(team) {
  S.score[team]++;
  S.goalTeam = team;
  S.phase = 'goal';
  S.phaseT = TUNE.goalPause;
  S.excite = 1;
  AudioSys.cheer();
  AudioSys.whistle(1);
  spawnConfetti();
}

function spawnConfetti() {
  var rng = makeRng((Date.now() % 100000) + S.score[0] * 31 + S.score[1] * 17);
  S.confetti = [];
  for (var i = 0; i < 130; i++) {
    S.confetti.push({
      x: 120 + rng() * (W - 240),
      y: -20 - rng() * 260,
      vy: 60 + rng() * 130,
      sway: rng() * Math.PI * 2,
      color: Math.floor(rng() * 5),
    });
  }
}

function startMatch() {
  S.score = [0, 0];
  S.clock = MATCH_SECONDS;
  S.excite = 0.3;
  resetPositions(0);
  S.phase = 'playing';
  AudioSys.whistle(1);
}

function endMatch() {
  S.phase = 'fulltime';
  S.phaseT = 0;
  AudioSys.whistle(3);
}

function update(dt) {
  // Global keys work in every phase.
  if (Input.pressed['KeyM']) AudioSys.toggleMute();
  if (Input.pressed['KeyR'] && S.phase !== 'title') startMatch();

  if (S.phase === 'title') {
    if (Input.pressed['Enter']) startMatch();
    return;
  }
  if (S.phase === 'fulltime') {
    if (Input.pressed['Enter']) startMatch();
    return;
  }
  if (S.phase === 'paused') {
    if (Input.pressed['KeyP'] || Input.pressed['Enter']) S.phase = S.pausedFrom || 'playing';
    return;
  }
  if (Input.pressed['KeyP']) { S.pausedFrom = S.phase; S.phase = 'paused'; return; }

  if (S.phase === 'goal') {
    S.phaseT -= dt;
    stepConfetti(dt);
    if (S.phaseT <= 0) {
      resetPositions(1 - S.goalTeam); // conceding team restarts
      S.phase = 'playing';
    }
    return;
  }
  if (S.phase === 'out') {
    S.phaseT -= dt;
    if (S.phaseT <= 0) {
      // The defending side restarts from where the ball left play.
      var spot = S.outSpot;
      resetPositions(S.outTeam);
      var mid = null;
      for (var i = 0; i < S.players.length; i++) {
        if (S.players[i].team === S.outTeam && S.players[i].role === 'MF') mid = S.players[i];
      }
      if (mid) { mid.x = spot.x; mid.y = spot.y; attachBallTo(mid); }
      S.phase = 'playing';
    }
    return;
  }

  // Playing: the clock runs, the players move, the ball flies.
  S.clock -= dt;
  if (S.clock <= 0) { S.clock = 0; endMatch(); return; }
  S.excite = Math.max(0.12, S.excite - dt * 0.045);
  AudioSys.setExcitement(S.excite);
  updatePlayers(dt);
  stepBall(dt);
  if (S.phase === 'playing') tryPickup(dt); // a goal or out call ends the play
  stepConfetti(dt);
}

function stepConfetti(dt) {
  for (var i = 0; i < S.confetti.length; i++) {
    var c = S.confetti[i];
    c.y += c.vy * dt;
    c.sway += dt * 3;
    c.x += Math.sin(c.sway) * 24 * dt;
    if (c.y > H + 10) { c.y = -12; c.x = 120 + S.rng() * (W - 240); }
  }
}
