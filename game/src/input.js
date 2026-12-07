// input.js — keyboard (WASD / arrows, Space shoot, X pass, Shift sprint)
// plus mouse (click to pass toward the cursor). Tracks held keys, edge
// presses, and the charge state of a held shot.
var Input = {
  keys: {},
  pressed: {},   // edge-triggered: true only on the frame the key went down
  mouse: { x: 0, y: 0, clicked: false, down: false },
  charge: 0,     // 0..1 shot charge while Space is held
  charging: false,
  shotReleased: false, // edge flag: Space was released this frame

  init: function (canvas) {
    var self = this;
    window.addEventListener('keydown', function (e) {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(e.code) >= 0) e.preventDefault();
      if (!self.keys[e.code]) self.pressed[e.code] = true;
      self.keys[e.code] = true;
      AudioSys.ensure();
      if (e.code === 'Space') self.charging = true;
    });
    window.addEventListener('keyup', function (e) {
      self.keys[e.code] = false;
      if (e.code === 'Space') { self.charging = false; self.shotReleased = true; }
    });
    window.addEventListener('blur', function () { self.keys = {}; self.charging = false; });
    canvas.addEventListener('mousemove', function (e) {
      var r = canvas.getBoundingClientRect();
      self.mouse.x = (e.clientX - r.left) * (W / r.width);
      self.mouse.y = (e.clientY - r.top) * (H / r.height);
    });
    canvas.addEventListener('mousedown', function (e) {
      self.mouse.down = true; self.mouse.clicked = true;
      AudioSys.ensure();
      e.preventDefault();
    });
    window.addEventListener('mouseup', function () { self.mouse.down = false; });
  },

  // Movement vector from WASD or arrow keys, normalized.
  moveVec: function () {
    var x = 0, y = 0, k = this.keys;
    if (k['KeyA'] || k['ArrowLeft']) x -= 1;
    if (k['KeyD'] || k['ArrowRight']) x += 1;
    if (k['KeyW'] || k['ArrowUp']) y -= 1;
    if (k['KeyS'] || k['ArrowDown']) y += 1;
    if (x !== 0 && y !== 0) { x *= 0.7071; y *= 0.7071; }
    return { x: x, y: y };
  },

  sprinting: function () {
    return !!(this.keys['ShiftLeft'] || this.keys['ShiftRight']);
  },

  // Consume edge presses at the end of each frame.
  endFrame: function () {
    this.pressed = {};
    this.mouse.clicked = false;
    this.shotReleased = false;
  },
};
