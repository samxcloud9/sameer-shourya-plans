/* The page as an instrument. Every sound is made live in the browser: no files. Off until the visitor turns it on. */
(function () {
  var button = document.getElementById('sound'), Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) { button.remove(); return; }
  var ctx, out, room, ear, drone, voices, glass, glassGain, filter, on = false, clicks = 0, lastHit = 0, data, quiet;
  var SCALE = [0, 3, 5, 7, 10], ROOT = 110; // A minor pentatonic: any two notes sound good together
  var CHORDS = [[0, 7, 15], [3, 10, 19], [-2, 5, 14], [5, 12, 20], [-4, 3, 12], [0, 12, 19]]; // one per site in the reel
  function note(i) { return ROOT * Math.pow(2, Math.floor(i / 5) + SCALE[((i % 5) + 5) % 5] / 12); }
  function semi(s) { return ROOT * Math.pow(2, s / 12); }

  function build() {
    ctx = new Ctx(); out = ctx.createGain(); out.gain.value = 0;
    var limit = ctx.createDynamicsCompressor(); ear = ctx.createAnalyser(); ear.fftSize = 64; data = new Uint8Array(ear.frequencyBinCount);
    room = ctx.createConvolver();
    var len = ctx.sampleRate * 2.4, echo = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var c = 0; c < 2; c++) for (var d = echo.getChannelData(c), i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    room.buffer = echo; var wet = ctx.createGain(); wet.gain.value = .35;
    room.connect(wet).connect(out); out.connect(limit).connect(ear).connect(ctx.destination);
    filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 300; filter.Q.value = 3;
    drone = ctx.createGain(); drone.gain.value = 0; filter.connect(drone); drone.connect(out); drone.connect(room);
    voices = CHORDS[0].map(function (s, i) { var o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = semi(s) / 1; o.detune.value = (i - 1) * 7; o.connect(filter); o.start(); return o; });
    glass = ctx.createOscillator(); glassGain = ctx.createGain(); glassGain.gain.value = 0; glass.connect(glassGain); glassGain.connect(out); glassGain.connect(room); glass.start();
  }
  function hit(freq, vol, long, type) {
    if (!on) return;
    var t = ctx.currentTime, g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .005); g.gain.exponentialRampToValueAtTime(.0001, t + long);
    g.connect(out); g.connect(room);
    [[1, 1, type || 'triangle'], [3.98, .22, 'sine']].forEach(function (p) {
      var o = ctx.createOscillator(), a = ctx.createGain(); o.type = p[2]; o.frequency.value = freq * p[0]; a.gain.value = p[1];
      o.connect(a).connect(g); o.start(t); o.stop(t + long);
    });
  }

  window.Sound = {
    letter: function (i) { hit(note(5 + i % 15), .22, 1.3); },
    knock: function (speed, width) { // two pills touching: long pills are low, short ones high
      var t = performance.now(); if (t - lastHit < 28) return; lastHit = t;
      hit(note(Math.max(3, 19 - Math.round(width / 18))), Math.min(.3, speed * .025), .5, 'sine');
    },
    boom: function () {
      if (!on) return;
      var t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(32, t + .55);
      g.gain.setValueAtTime(.9, t); g.gain.exponentialRampToValueAtTime(.0001, t + 1.1); o.connect(g).connect(out); o.start(t); o.stop(t + 1.1);
      for (var i = 0; i < 9; i++) setTimeout(hit, 60 + i * 55, note(8 + i), .13, 1.2);
    },
    reel: function (site, open, wave, inside, drop, high) {
      if (!on) return;
      var t = ctx.currentTime, soft = .12;
      voices.forEach(function (o, i) { o.frequency.setTargetAtTime(semi(CHORDS[site % 6][i]), t, soft); });
      filter.frequency.setTargetAtTime(260 + 2600 * Math.sin(Math.PI * open) * (.35 + wave), t, soft);
      drone.gain.setTargetAtTime(inside ? .035 + wave * .06 : 0, t, .35);
      glass.frequency.setTargetAtTime(note(10 + Math.round((1 - high) * 12)), t, .04);
      glassGain.gain.setTargetAtTime(drop ? Math.min(.07, wave * .12) : 0, t, .08);
    }
  };

  function set(yes) {
    if (yes && !ctx) build();
    on = yes; clearTimeout(quiet);
    if (on) ctx.resume(); else if (ctx) quiet = setTimeout(function () { ctx.suspend(); }, 400);
    if (ctx) out.gain.setTargetAtTime(on ? .7 : 0, ctx.currentTime, .08);
    button.setAttribute('aria-pressed', String(on)); button.classList.add('met');
    document.documentElement.classList.toggle('sounding', on);
    if (on) { [5, 7, 9, 10, 12, 15].forEach(function (n, i) { setTimeout(hit, 80 + i * 90, note(n), .2, 1.8); }); bars(); window.dispatchEvent(new Event('scroll')); }
  }
  var sticks = button.querySelectorAll('i');
  function bars() {
    ear.getByteFrequencyData(data);
    sticks.forEach(function (s, i) { s.style.transform = 'scaleY(' + (on ? .2 + data[1 + i * 2] / 255 : .2) + ')'; });
    if (on) requestAnimationFrame(bars);
  }
  button.addEventListener('click', function () { set(!on); });
  document.addEventListener('visibilitychange', function () { if (ctx && on) document.hidden ? ctx.suspend() : ctx.resume(); });

  /* Every press climbs the scale; chat messages answer each other. */
  document.addEventListener('click', function (e) { if (e.target.closest('a,button') && !e.target.closest('#sound,#send')) hit(note(7 + clicks++ % 9), .16, .7); });
  new MutationObserver(function (ms) {
    ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (!n.classList.contains('wait')) { var b = n.classList.contains('bot'); hit(note(b ? 8 : 12), .16, .5, 'sine'); setTimeout(hit, 90, note(b ? 10 : 14), .16, .7, 'sine'); } }); });
  }).observe(document.getElementById('log'), { childList: true });
})();
