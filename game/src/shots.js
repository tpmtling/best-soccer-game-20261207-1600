// shots.js — staged scenes for the entry screenshots. Each preset places
// the real game objects (players, ball, score, clock) and freezes the
// simulation, so the screenshot is a true render of the game's own code.
// ?shot=cover | action | goal | fulltime  (seed optional, default 7)

function makeCrowd(seed) {
  var rng = makeRng(seed);
  var crowd = [];
  var bands = [
    { x: 24, y: 18, w: W - 48, h: 50 },
    { x: 24, y: H - 68, w: W - 48, h: 50 },
    { x: 18, y: 98, w: 44, h: H - 196 },
    { x: W - 62, y: 98, w: 44, h: H - 196 },
  ];
  for (var b = 0; b < bands.length; b++) {
    var band = bands[b];
    var nx = Math.floor(band.w / 11), ny = Math.floor(band.h / 11);
    for (var ix = 0; ix < nx; ix++) {
      for (var iy = 0; iy < ny; iy++) {
        if (rng() < 0.18) continue; // a few empty seats
        crowd.push({
          x: band.x + 5 + ix * 11 + rng() * 4,
          y: band.y + 5 + iy * 11 + rng() * 4,
          color: Math.floor(rng() * 7),
          phase: rng() * Math.PI * 2,
          energy: 0.4 + rng() * 0.6,
        });
      }
    }
  }
  return crowd;
}

function stageShot(name) {
  var midY = PITCH.y + PITCH.h / 2;
  if (name === 'cover') {
    // Kickoff: both teams in formation, ball at the centre spot.
    S.phase = 'playing';
    S.clock = MATCH_SECONDS;
    resetPositions(0);
    S.ball.x = PITCH.x + PITCH.w / 2;
    S.ball.y = midY;
    S.excite = 0.35;
  } else if (name === 'action') {
    // A rising shot is halfway to the right goal; the keeper dives for it.
    S.phase = 'playing';
    S.clock = 64;
    S.score = [1, 0];
    resetPositions(1);
    var shooter = S.players[4]; // home forward
    shooter.x = PITCH.x + PITCH.w - 330; shooter.y = midY - 60;
    shooter.face = 0;
    var keeper = S.players[5]; // away keeper
    keeper.x = PITCH.x + PITCH.w - 18; keeper.y = midY + 30;
    S.ball.owner = null;
    S.ball.x = PITCH.x + PITCH.w - 190; S.ball.y = midY - 18;
    S.ball.vx = 620; S.ball.vy = 40; S.ball.vz = 60; S.ball.z = 42;
    S.ball.freeTimer = 0;
    S.controlled = shooter;
    S.excite = 0.85;
  } else if (name === 'goal') {
    // The ball is in the net, the crowd erupts, confetti falls.
    S.phase = 'goal';
    S.goalTeam = 0;
    S.score = [1, 0];
    S.clock = 58;
    resetPositions(1);
    var scorer = S.players[4];
    scorer.x = PITCH.x + PITCH.w - 300; scorer.y = midY - 40;
    scorer.face = Math.PI;
    S.ball.owner = null;
    S.ball.x = PITCH.x + PITCH.w + 14; S.ball.y = midY + 6;
    S.ball.vx = 0; S.ball.vy = 0; S.ball.vz = 0; S.ball.z = 0;
    S.controlled = scorer;
    S.excite = 1;
    spawnConfetti();
    // The staged shot renders once with no ticks, so scatter the confetti
    // across the frame instead of leaving it above the viewport.
    for (var i = 0; i < S.confetti.length; i++) {
      S.confetti[i].y = S.rng() * H * 0.75;
    }
  } else if (name === 'fulltime') {
    S.phase = 'fulltime';
    S.score = [2, 1];
    S.clock = 0;
    resetPositions(0);
    S.ball.x = PITCH.x + PITCH.w / 2; S.ball.y = midY;
    S.excite = 0.5;
  }
}
