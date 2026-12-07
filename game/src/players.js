// players.js — the ten players: movement, stamina, tackling, and the AI
// that positions teammates, presses the ball, and guards the goal.
// The human controls one home player (S.controlled); everyone else is AI.

function makePlayer(team, slot, x, y) {
  return {
    team: team, role: slot.role, num: slot.num,
    x: x, y: y, vx: 0, vy: 0, face: team === 0 ? 0 : Math.PI,
    stamina: 100, tackleT: 0, tackleCd: 0, shootCd: 0,
    home: { x: x, y: y }, // formation anchor, refreshed on kickoff
  };
}

function makeTeams() {
  var players = [];
  for (var t = 0; t < 2; t++) {
    for (var i = 0; i < FORMATION.length; i++) {
      var slot = FORMATION[i];
      // Formation is given attacking right; mirror it for the away side.
      var fx = TEAMS[t].attacks === 1 ? slot.x : 1 - slot.x;
      var x = PITCH.x + fx * PITCH.w;
      var y = PITCH.y + slot.y * PITCH.h;
      players.push(makePlayer(t, slot, x, y));
    }
  }
  return players;
}

// Where a player wants to stand when their team does not have the ball:
// formation anchor shifted toward the ball, staying goal-side.
function defensiveSpot(p) {
  var b = S.ball;
  var pull = 0.35;
  var x = lerp(p.home.x, b.x, pull);
  var y = lerp(p.home.y, b.y, pull);
  if (p.role === 'GK') { x = p.home.x; y = clamp(b.y, PITCH.y + PITCH.h / 2 - GOAL.half, PITCH.y + PITCH.h / 2 + GOAL.half); }
  return { x: x, y: y };
}

// Where a player wants to stand when their team has the ball: push up,
// spread wide, and offer a passing lane.
function attackingSpot(p) {
  var dir = TEAMS[p.team].attacks;
  var x = p.home.x + dir * PITCH.w * 0.14;
  var y = p.home.y;
  if (p.role === 'FW') x = p.home.x + dir * PITCH.w * 0.22;
  if (p.role === 'GK') { x = p.home.x; y = PITCH.y + PITCH.h / 2; }
  return { x: clamp(x, PITCH.x + 20, PITCH.x + PITCH.w - 20), y: clamp(y, PITCH.y + 20, PITCH.y + PITCH.h - 20) };
}

function moveToward(p, tx, ty, speed, dt) {
  var dx = tx - p.x, dy = ty - p.y;
  var d = Math.sqrt(dx * dx + dy * dy);
  if (d < 2) { p.vx *= 0.8; p.vy *= 0.8; return; }
  var want = Math.min(speed, d * 6);
  p.vx = dx / d * want; p.vy = dy / d * want;
  p.face = Math.atan2(p.vy, p.vx);
}

function stepPlayerPhysics(p, dt) {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  // Keep everyone on the grass (keepers may step a little into the goal).
  var margin = p.role === 'GK' ? GOAL.depth : 0;
  p.x = clamp(p.x, PITCH.x - margin + PLAYER_R, PITCH.x + PITCH.w + margin - PLAYER_R);
  p.y = clamp(p.y, PITCH.y + PLAYER_R, PITCH.y + PITCH.h - PLAYER_R);
  if (p.tackleCd > 0) p.tackleCd -= dt;
  if (p.shootCd > 0) p.shootCd -= dt;
}

// Steal the ball by pressing against the carrier; the carrier's team
// gets a brief window to pass or shoot before the tackle lands.
function tryTackle(p, dt) {
  var b = S.ball;
  if (!b.owner || b.owner.team === p.team) return;
  var carrier = b.owner;
  var d = dist(p.x, p.y, carrier.x, carrier.y);
  if (d < PLAYER_R * 2 + 4 && p.tackleCd <= 0) {
    p.tackleT += dt;
    if (p.tackleT >= TUNE.tackleTime) {
      p.tackleT = 0; p.tackleCd = TUNE.tackleCooldown;
      attachBallTo(p);
      b.lastTouch = p;
      if (p.team === 0) S.controlled = p;
      AudioSys.kick(0.2);
    }
  } else {
    p.tackleT = 0;
  }
}

// The AI brain, run for every non-controlled player.
function updateAI(p, dt) {
  var b = S.ball;
  var myBall = b.owner && b.owner.team === p.team;
  var speed = TUNE.walkSpeed * TUNE.aiSpeed;
  var tx, ty;

  if (p.role === 'GK') {
    // Guard the line; rush out only when a loose ball is close and slow.
    var goalX = p.team === 0 ? PITCH.x : PITCH.x + PITCH.w;
    var midY = PITCH.y + PITCH.h / 2;
    if (!b.owner && ballSpeed() < 260 && dist(b.x, b.y, goalX, midY) < 200) {
      moveToward(p, b.x, b.y, speed, dt);
    } else {
      var gy = clamp(b.y, midY - GOAL.half + 6, midY + GOAL.half - 6);
      moveToward(p, goalX + (p.team === 0 ? 14 : -14), gy, speed * 0.9, dt);
    }
    stepPlayerPhysics(p, dt);
    return;
  }

  if (b.owner === p) {
    // Ball carrier: dribble at goal, shoot when close, pass when pressed.
    var goalX = p.team === 0 ? PITCH.x + PITCH.w : PITCH.x;
    var goalY = PITCH.y + PITCH.h / 2;
    var dGoal = dist(p.x, p.y, goalX, goalY);
    var pressed = false;
    for (var i = 0; i < S.players.length; i++) {
      var q = S.players[i];
      if (q.team !== p.team && dist(q.x, q.y, p.x, p.y) < 70) { pressed = true; break; }
    }
    if (dGoal < 270 && p.shootCd <= 0) {
      p.shootCd = 2.2;
      shootBall(p, 0.55 + S.rng() * 0.4);
      return;
    }
    if (pressed && S.rng() < dt * 2.5) {
      passBall(p, goalX, goalY);
      return;
    }
    moveToward(p, goalX, goalY + (S.rng() - 0.5) * 40, speed, dt);
    stepPlayerPhysics(p, dt);
    return;
  }

  if (myBall) {
    var spot = attackingSpot(p);
    moveToward(p, spot.x, spot.y, speed * 0.85, dt);
  } else {
    // Defending: the nearest outfielder presses, the rest hold shape.
    var nearest = null, nd = 1e9;
    for (var j = 0; j < S.players.length; j++) {
      var r = S.players[j];
      if (r.team === p.team && r.role !== 'GK') {
        var dd = dist(r.x, r.y, b.x, b.y);
        if (dd < nd) { nd = dd; nearest = r; }
      }
    }
    if (nearest === p) {
      moveToward(p, b.x, b.y, speed * 1.06, dt); // the presser runs harder
    } else {
      var ds = defensiveSpot(p);
      moveToward(p, ds.x, ds.y, speed * 0.85, dt);
    }
  }
  tryTackle(p, dt);
  stepPlayerPhysics(p, dt);
}

// The human-controlled player: WASD/arrows, Shift sprint, Space shoot,
// X or click to pass. Shooting charges while Space is held.
function updateControlled(p, dt) {
  var mv = Input.moveVec();
  var sprint = Input.sprinting() && p.stamina > 12 && (mv.x !== 0 || mv.y !== 0);
  var speed = sprint ? TUNE.sprintSpeed : TUNE.walkSpeed;
  if (sprint) p.stamina = Math.max(0, p.stamina - TUNE.staminaDrain * dt);
  else p.stamina = Math.min(100, p.stamina + (mv.x !== 0 || mv.y !== 0 ? TUNE.staminaRegen : TUNE.staminaRegenIdle) * dt);

  p.vx = mv.x * speed; p.vy = mv.y * speed;
  if (mv.x !== 0 || mv.y !== 0) p.face = Math.atan2(mv.y, mv.x);
  stepPlayerPhysics(p, dt);
  tryTackle(p, dt);

  var b = S.ball;
  if (b.owner === p) {
    if (Input.charging) Input.charge = Math.min(1, Input.charge + dt / 0.6);
    if (Input.shotReleased) {
      // A tap still shoots: a zero charge counts as a quick low effort.
      shootBall(p, Math.max(Input.charge, 0.25));
      Input.charge = 0;
    }
    if (Input.pressed['KeyX']) passBall(p, p.x + Math.cos(p.face) * 200, p.y + Math.sin(p.face) * 200);
    if (Input.mouse.clicked) passBall(p, Input.mouse.x, Input.mouse.y);
  } else {
    Input.charge = 0;
  }
}

// After the ball changes hands, control switches to the home player
// nearest the ball so the human is always in the action.
function refreshControl() {
  var best = null, bd = 1e9;
  for (var i = 0; i < S.players.length; i++) {
    var p = S.players[i];
    if (p.team !== 0 || p.role === 'GK') continue;
    var d = dist(p.x, p.y, S.ball.x, S.ball.y);
    if (d < bd) { bd = d; best = p; }
  }
  if (best) S.controlled = best;
}

function updatePlayers(dt) {
  for (var i = 0; i < S.players.length; i++) {
    var p = S.players[i];
    if (p === S.controlled && S.phase === 'playing') updateControlled(p, dt);
    else updateAI(p, dt);
  }
  if (S.phase === 'playing' && (!S.ball.owner || S.ball.owner.team !== 0)) {
    // Keep control near the play even while the opponents have it.
    if (!S.controlled || S.controlled.role === 'GK') refreshControl();
    else if (S.ball.owner && S.ball.owner.team === 1) refreshControl();
  }
}
