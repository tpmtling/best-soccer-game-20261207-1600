// physics.js — the ball: dribbling, loose-ball motion, shots, passes,
// goal detection and out-of-bounds handling. Possession is a player
// reference on S.ball.owner (null while the ball is loose).

function ballSpeed() {
  return Math.sqrt(S.ball.vx * S.ball.vx + S.ball.vy * S.ball.vy);
}

// Put the ball at a player's feet, slightly ahead of where they face.
function attachBallTo(p) {
  S.ball.owner = p;
  S.ball.vx = 0; S.ball.vy = 0; S.ball.vz = 0; S.ball.z = 0;
  S.ball.x = p.x + Math.cos(p.face) * (PLAYER_R + 4);
  S.ball.y = p.y + Math.sin(p.face) * (PLAYER_R + 4);
}

function releaseBall(vx, vy, vz) {
  S.ball.owner = null;
  S.ball.vx = vx; S.ball.vy = vy; S.ball.vz = vz || 0;
  S.ball.freeTimer = TUNE.pickupDelay;
}

// A shot at the opponent goal. power 0..1 sets speed and height, so a
// charged shot rises over the keeper; a tap is a low driven effort.
function shootBall(p, power) {
  var goalX = p.team === 0 ? PITCH.x + PITCH.w : PITCH.x;
  var goalY = PITCH.y + PITCH.h / 2;
  var aim = angleTo(p.x, p.y, goalX, goalY);
  // Slight aim error shrinks as the shooter gets closer.
  var d = dist(p.x, p.y, goalX, goalY);
  aim += (S.rng() - 0.5) * clamp(120 / d, 0.04, 0.22);
  var speed = TUNE.shootBase + TUNE.shootCharge * power;
  releaseBall(Math.cos(aim) * speed, Math.sin(aim) * speed, TUNE.shotHeight * power * power);
  S.ball.lastTouch = p;
  AudioSys.kick(0.5 + power * 0.5);
  S.excite = clamp(S.excite + 0.25 + power * 0.3, 0, 1);
}

// A pass to the teammate best aligned with the desired direction.
function passBall(p, tx, ty) {
  var mates = S.players.filter(function (q) { return q.team === p.team && q !== p; });
  var want = Math.atan2(ty - p.y, tx - p.x);
  var best = null, bestScore = -Infinity;
  for (var i = 0; i < mates.length; i++) {
    var q = mates[i];
    var a = angleTo(p.x, p.y, q.x, q.y);
    var diff = Math.abs(Math.atan2(Math.sin(a - want), Math.cos(a - want)));
    var d = dist(p.x, p.y, q.x, q.y);
    // Prefer a well-aligned, reasonably close teammate; never pass backwards
    // to the keeper unless nothing else is on.
    var score = -diff * 2.2 - d / 900 + (q.role === 'GK' ? -0.9 : 0);
    if (score > bestScore) { bestScore = score; best = q; }
  }
  if (!best) return;
  var lead = 0.18;
  var px = best.x + best.vx * lead, py = best.y + best.vy * lead;
  var d = dist(p.x, p.y, px, py);
  var sp = TUNE.passSpeed;
  releaseBall((px - p.x) / d * sp, (py - p.y) / d * sp, 0);
  S.ball.target = best;
  S.ball.lastTouch = p;
  AudioSys.kick(0.25);
}

function stepBall(dt) {
  var b = S.ball;
  if (b.owner) { attachBallTo(b.owner); return; }
  if (b.freeTimer > 0) b.freeTimer -= dt;
  // Height arc: z rises then falls back to the grass.
  if (b.z > 0 || b.vz !== 0) {
    b.vz -= 520 * dt;
    b.z += b.vz * dt;
    if (b.z <= 0) { b.z = 0; b.vz = 0; }
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  var drag = Math.pow(TUNE.friction, dt * 60);
  b.vx *= drag; b.vy *= drag;
  if (ballSpeed() < TUNE.ballStop) { b.vx = 0; b.vy = 0; }

  // Goal detection: the whole ball crossing the line inside the mouth and
  // under the bar is a goal. The out-of-bounds check below must not fire
  // first while the ball is still travelling into the net.
  var midY = PITCH.y + PITCH.h / 2;
  var inMouth = Math.abs(b.y - midY) < GOAL.half && b.z < GOAL.bar;
  if (inMouth && b.x < PITCH.x) {
    onGoal(1); return; // away scores at the left goal
  }
  if (inMouth && b.x > PITCH.x + PITCH.w) {
    onGoal(0); return; // home scores at the right goal
  }
  // Out of bounds anywhere else: stop play and hand the ball to the
  // defending side. The mouth corridor is exempt: a ball there is either
  // a goal (above) or on its way back into play.
  var out = (b.x < PITCH.x - 4 || b.x > PITCH.x + PITCH.w + 4) && !inMouth ||
            b.y < PITCH.y - 4 || b.y > PITCH.y + PITCH.h + 4;
  if (out) {
    var last = b.lastTouch;
    var defending = last ? 1 - last.team : 0;
    S.phase = 'out';
    S.phaseT = TUNE.outPause;
    S.outTeam = defending;
    S.outSpot = { x: clamp(b.x, PITCH.x + 60, PITCH.x + PITCH.w - 60), y: clamp(b.y, PITCH.y + 60, PITCH.y + PITCH.h - 60) };
    b.vx = 0; b.vy = 0; b.vz = 0; b.z = 0;
    AudioSys.whistle(1);
  }
}

// A loose ball is picked up by the first player close enough once the
// pickup delay has expired. The intended receiver gets a small priority.
function tryPickup(dt) {
  var b = S.ball;
  if (b.owner || b.freeTimer > 0) return;
  var best = null, bestD = 1e9;
  for (var i = 0; i < S.players.length; i++) {
    var p = S.players[i];
    var d = dist(p.x, p.y, b.x, b.y);
    var reach = PLAYER_R + BALL_R + 5;
    if (b.target === p) reach += 8;
    if (d < reach && d < bestD) { bestD = d; best = p; }
  }
  if (best) {
    attachBallTo(best);
    b.target = null;
    if (best.team === 0) S.controlled = best;
  }
}
