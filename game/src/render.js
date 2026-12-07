// render.js — draws everything on the canvas: the stands and crowd, the
// striped pitch with its markings, both goals, the players and the ball
// (with a shadow that lifts as a shot rises), the scoreboard and clock,
// and the goal / full-time banners with confetti.

function drawCrowd(ctx, t) {
  // Stands ring the pitch: four bands of animated spectator dots.
  var bands = [
    { x: 18, y: 12, w: W - 36, h: 62 },
    { x: 18, y: H - 74, w: W - 36, h: 62 },
    { x: 12, y: 92, w: 56, h: H - 184 },
    { x: W - 68, y: 92, w: 56, h: H - 184 },
  ];
  ctx.fillStyle = '#1e293b';
  for (var b = 0; b < bands.length; b++) ctx.fillRect(bands[b].x, bands[b].y, bands[b].w, bands[b].h);
  var palette = ['#f8fafc', '#fbbf24', '#38bdf8', '#f472b6', '#a3e635', '#fb7185', '#c4b5fd'];
  var jump = 1 + S.excite * 7;
  for (var i = 0; i < S.crowd.length; i++) {
    var c = S.crowd[i];
    var bob = Math.abs(Math.sin(t * 2.2 + c.phase)) * jump * c.energy;
    ctx.fillStyle = palette[c.color];
    ctx.fillRect(c.x, c.y - bob, 5, 5);
  }
}

function drawPitch(ctx) {
  // Mowing stripes.
  for (var i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#22a355' : '#1f9a4e';
    ctx.fillRect(PITCH.x + i * (PITCH.w / 10), PITCH.y, PITCH.w / 10 + 1, PITCH.h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, six-yard boxes, spots and arcs, both ends.
  var boxes = [
    { x: PITCH.x, w: 150, dir: 1 },
    { x: PITCH.x + PITCH.w, w: -150, dir: -1 },
  ];
  for (var k = 0; k < boxes.length; k++) {
    var bx = boxes[k].x, bw = boxes[k].w, dir = boxes[k].dir;
    var midY = PITCH.y + PITCH.h / 2;
    ctx.strokeRect(Math.min(bx, bx + bw), midY - 132, Math.abs(bw), 264);
    ctx.strokeRect(Math.min(bx, bx + dir * 58), midY - 78, 58, 156);
    ctx.beginPath();
    ctx.arc(bx + dir * 104, midY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx + dir * 104, midY, 58, dir === 1 ? -0.93 : Math.PI - 0.93, dir === 1 ? 0.93 : Math.PI + 0.93);
    ctx.stroke();
  }
  // Corner arcs.
  var corners = [
    [PITCH.x, PITCH.y, 0], [PITCH.x + PITCH.w, PITCH.y, Math.PI / 2],
    [PITCH.x + PITCH.w, PITCH.y + PITCH.h, Math.PI], [PITCH.x, PITCH.y + PITCH.h, -Math.PI / 2],
  ];
  for (var c = 0; c < corners.length; c++) {
    ctx.beginPath();
    ctx.arc(corners[c][0], corners[c][1], 14, corners[c][2], corners[c][2] + Math.PI / 2);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  var midY = PITCH.y + PITCH.h / 2;
  var ends = [
    { x: PITCH.x, dir: -1 },
    { x: PITCH.x + PITCH.w, dir: 1 },
  ];
  for (var i = 0; i < ends.length; i++) {
    var gx = ends[i].x, dir = ends[i].dir;
    // Net.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(gx, gx + dir * GOAL.depth), midY - GOAL.half, GOAL.depth, GOAL.half * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (var ny = -GOAL.half; ny <= GOAL.half; ny += 13) {
      ctx.beginPath();
      ctx.moveTo(gx, midY + ny);
      ctx.lineTo(gx + dir * GOAL.depth, midY + ny);
      ctx.stroke();
    }
    // Frame: posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, midY - GOAL.half);
    ctx.lineTo(gx + dir * GOAL.depth, midY - GOAL.half);
    ctx.lineTo(gx + dir * GOAL.depth, midY + GOAL.half);
    ctx.lineTo(gx, midY + GOAL.half);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(gx, midY - GOAL.half, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(gx, midY + GOAL.half, 5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawPlayer(ctx, p, t) {
  var team = TEAMS[p.team];
  var bob = (p.vx !== 0 || p.vy !== 0) ? Math.sin(t * 14 + p.num * 2) * 1.5 : 0;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + PLAYER_R - 2, PLAYER_R * 0.9, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Shirt.
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(p.x, p.y + bob * 0.3, PLAYER_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.stroke();
  // Direction tick and number.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + Math.cos(p.face) * (PLAYER_R + 5), p.y + Math.sin(p.face) * (PLAYER_R + 5));
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);
  // The human's player gets a ring and a stamina arc.
  if (p === S.controlled && S.phase !== 'title') {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = p.stamina < 25 ? '#ef4444' : '#4ade80';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (p.stamina / 100));
    ctx.stroke();
  }
}

function drawBall(ctx) {
  var b = S.ball;
  var lift = b.z * 0.55;
  // Shadow stays on the grass and shrinks as the ball rises.
  var shScale = clamp(1 - b.z / 220, 0.45, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + 4, BALL_R * shScale, 3.5 * shScale, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ball with panels, plus a motion trail at speed so it reads in flight.
  var sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
  if (sp > 240) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx / sp * 26, b.y - lift - b.vy / sp * 26);
    ctx.lineTo(b.x, b.y - lift);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(b.x, b.y - lift, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(b.x - 2, b.y - lift - 1, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(b.x + 3.5, b.y - lift + 3, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

function drawScoreboard(ctx) {
  var cx = W / 2;
  var top = 16;
  ctx.fillStyle = 'rgba(15,23,42,0.92)';
  roundRect(ctx, cx - 210, top, 420, 44, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  var remain = Math.max(0, Math.ceil(S.clock));
  var mm = Math.floor(remain / 60), ss = remain % 60;
  var clock = (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss;
  ctx.fillText('RIV', cx - 168, top + 22);
  ctx.fillStyle = '#60a5fa';
  ctx.fillText(String(S.score[0]), cx - 118, top + 22);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('—', cx - 88, top + 22);
  ctx.fillStyle = '#f87171';
  ctx.fillText(String(S.score[1]), cx - 58, top + 22);
  ctx.fillText('HAR', cx - 8, top + 22);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 22px system-ui, monospace';
  ctx.fillText(clock, cx + 92, top + 22);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  var phaseLabel = S.phase === 'goal' ? 'GOAL!' : S.phase === 'fulltime' ? 'FULL TIME' : S.phase === 'out' ? 'OUT — RESTART' : S.phase === 'title' ? 'KICK OFF' : 'LIVE';
  ctx.fillText(phaseLabel, cx + 140, top + 23);
}

function drawBanner(ctx, title, sub) {
  ctx.fillStyle = 'rgba(15,23,42,0.78)';
  roundRect(ctx, W / 2 - 330, H / 2 - 92, 660, 150, 14);
  ctx.fill();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3;
  roundRect(ctx, W / 2 - 330, H / 2 - 92, 660, 150, 14);
  ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, W / 2, H / 2 - 28);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(sub, W / 2, H / 2 + 32);
}

function drawConfetti(ctx) {
  var cols = ['#facc15', '#38bdf8', '#f472b6', '#a3e635', '#ffffff'];
  for (var i = 0; i < S.confetti.length; i++) {
    var c = S.confetti[i];
    ctx.fillStyle = cols[c.color];
    ctx.fillRect(c.x, c.y, 7, 4);
  }
}

function drawOverlay(ctx) {
  ctx.fillStyle = 'rgba(2,6,23,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('RIVERSIDE STRIKERS', W / 2, H / 2 - 120);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Riverside Blues  vs  Harbor Reds  ·  5-a-side  ·  2-minute match', W / 2, H / 2 - 62);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Move  WASD / Arrows      Sprint  Shift (uses stamina)', W / 2, H / 2 + 6);
  ctx.fillText('Shoot  Space — hold to charge, rising shot      Pass  X or click', W / 2, H / 2 + 40);
  ctx.fillText('Pause  P      Mute  M      Restart  R', W / 2, H / 2 + 74);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Press ENTER to kick off', W / 2, H / 2 + 130);
}

function drawFullTime(ctx) {
  ctx.fillStyle = 'rgba(2,6,23,0.62)';
  ctx.fillRect(0, 0, W, H);
  var winner = S.score[0] > S.score[1] ? 'RIVERSIDE WIN!' : S.score[1] > S.score[0] ? 'HARBOR WIN!' : 'IT\'S A DRAW!';
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FULL TIME', W / 2, H / 2 - 110);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('RIV  ' + S.score[0] + '  —  ' + S.score[1] + '  HAR', W / 2, H / 2 - 40);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '26px system-ui, sans-serif';
  ctx.fillText(winner, W / 2, H / 2 + 22);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press R or ENTER for a rematch', W / 2, H / 2 + 80);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(2,6,23,0.5)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 48px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PAUSED', W / 2, H / 2 - 10);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Press P to resume', W / 2, H / 2 + 36);
}

function drawHint(ctx) {
  if (S.phase !== 'playing') return;
  ctx.fillStyle = 'rgba(15,23,42,0.85)';
  roundRect(ctx, 14, H - 52, 560, 36, 8);
  ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  var charge = Input.charge > 0 ? '  ·  SHOT ' + Math.round(Input.charge * 100) + '% — release to strike!' : '';
  ctx.fillText('WASD move · Shift sprint · Space shoot · X / click pass' + charge, 28, H - 34);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function draw(t) {
  var ctx = S.ctx;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, W, H);
  drawCrowd(ctx, t);
  drawPitch(ctx);
  drawGoals(ctx);
  var sorted = S.players.slice().sort(function (a, b) { return a.y - b.y; });
  for (var i = 0; i < sorted.length; i++) drawPlayer(ctx, sorted[i], t);
  drawBall(ctx);
  drawConfetti(ctx);
  drawScoreboard(ctx);
  drawHint(ctx);
  if (S.phase === 'title') drawOverlay(ctx);
  else if (S.phase === 'goal') drawBanner(ctx, 'GOAL!', TEAMS[S.goalTeam].name + ' score — ' + S.score[0] + ' : ' + S.score[1]);
  else if (S.phase === 'fulltime') drawFullTime(ctx);
  else if (S.phase === 'paused') drawPaused(ctx);
}
