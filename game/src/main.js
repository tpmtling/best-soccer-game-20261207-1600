// main.js — boot: create state, wire input, run the loop. A staged
// screenshot (?shot=...) renders one frozen scene instead of playing.
(function () {
  var params = new URLSearchParams(window.location.search);
  var seed = parseInt(params.get('seed') || '7', 10) || 7;
  var shot = params.get('shot');

  var canvas = document.getElementById('game');
  S = createState(seed);
  S.ctx = canvas.getContext('2d');

  Input.init(canvas);
  resetPositions(0);
  S.phase = 'title';

  if (shot) {
    // Staged screenshots render the scene frozen: no simulation ticks,
    // so the capture is identical on every run.
    stageShot(shot);
    S.staged = true;
    draw(0.5);
    document.title = 'Riverside Strikers — ' + shot;
  } else {
    var last = performance.now();
    var t = 0;
    function frame(now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      update(dt);
      draw(t);
      Input.endFrame();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // Probe handle for automated smoke tests: state, score and clock.
  window.__soccer = {
    state: function () {
      return {
        phase: S.phase,
        score: S.score.slice(),
        clock: Math.round(S.clock * 10) / 10,
        ball: { x: Math.round(S.ball.x), y: Math.round(S.ball.y), owner: S.ball.owner ? S.ball.owner.team + ':' + S.ball.owner.num : null },
        controlled: S.controlled ? S.controlled.num : null,
        players: S.players.length,
      };
    },
  };
})();
