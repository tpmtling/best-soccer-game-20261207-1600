// audio.js — all sound is synthesized with WebAudio: no audio files.
// Kick thump, referee whistle, crowd bed and goal cheer. The context is
// created on the first user gesture so autoplay policy never blocks play.
var AudioSys = {
  ctx: null,
  muted: false,
  crowdGain: null,
  crowdSrc: null,

  ensure: function () {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.startCrowd();
    } catch (e) { this.ctx = null; }
  },

  toggleMute: function () {
    this.muted = !this.muted;
    if (this.crowdGain) this.crowdGain.gain.value = this.muted ? 0 : 0.05;
    return this.muted;
  },

  // Looping filtered noise that sounds like a distant crowd bed.
  startCrowd: function () {
    var ctx = this.ctx;
    var len = ctx.sampleRate * 2;
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    var src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    var filt = ctx.createBiquadFilter();
    filt.type = 'bandpass'; filt.frequency.value = 480; filt.Q.value = 0.6;
    var gain = ctx.createGain();
    gain.gain.value = this.muted ? 0 : 0.05;
    src.connect(filt); filt.connect(gain); gain.connect(ctx.destination);
    src.start();
    this.crowdSrc = src; this.crowdGain = gain;
  },

  // Crowd volume follows the excitement level 0..1.
  setExcitement: function (level) {
    if (!this.crowdGain || this.muted) return;
    var target = 0.04 + level * 0.16;
    this.crowdGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.4);
  },

  blip: function (freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    var ctx = this.ctx, t = ctx.currentTime;
    var osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type || 'sine'; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  },

  kick: function (power) {
    this.blip(150 + power * 60, 0.09, 'triangle', 0.25 + power * 0.2, 55);
  },

  whistle: function (times) {
    var self = this;
    for (var i = 0; i < times; i++) {
      (function (k) {
        setTimeout(function () { self.blip(2350, 0.32, 'square', 0.07); }, k * 380);
      })(i);
    }
  },

  // A rising cheer: noise burst plus a little major-arpeggio jingle.
  cheer: function () {
    if (!this.ctx || this.muted) return;
    var ctx = this.ctx, t = ctx.currentTime;
    var len = ctx.sampleRate * 1;
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource(); src.buffer = buf;
    var filt = ctx.createBiquadFilter();
    filt.type = 'bandpass'; filt.frequency.value = 900; filt.Q.value = 0.4;
    var g = ctx.createGain(); g.gain.value = 0.5;
    src.connect(filt); filt.connect(g); g.connect(ctx.destination);
    src.start(t);
    var notes = [523, 659, 784, 1047];
    for (var n = 0; n < notes.length; n++) {
      (function (f, delay) {
        setTimeout(function () { AudioSys.blip(f, 0.5, 'triangle', 0.14); }, delay);
      })(notes[n], n * 110);
    }
  },
};
