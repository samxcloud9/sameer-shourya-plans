/* The voice of the page. Every sound is made in the browser, there are no files. Off until the visitor turns it on.
   Things that are struck (letters, moons, drops, touches) are drawn once, away from the main thread, onto one long sheet of sound
   and then only played from it, so a flood of them costs almost nothing. Things that live (the chord, the breath, the being,
   the engines) are played live. Everything runs on the audio clock, with ramps, so nothing clicks. */
(function () {
  var button = document.getElementById('sound'), Ctx = window.AudioContext || window.webkitAudioContext, T = window.Tick;
  if (!Ctx || !window.OfflineAudioContext || !window.StereoPannerNode || !window.ConstantSourceNode) { button.remove(); return; }
  var ctx, rate, master, hush, bus, send, ear, noise, sheet, marks = {}, near, far, rain, being, reedy, voices = [], knobs = {}, chord;
  var S, on = false, awake = false, ready = false, rest, loud = 0, wake = 0, steered = 0, presses = 0, rung = 0, ground = 0, flying = 0, passed = 0, touched = 0, squeak = 0;
  var LOUD = .66, want = { site: 0, open: 0, speed: 0, at: -9 }, hero = false, bloom = 0;

  /* A minor pentatonic: any two notes sound good together, so nobody can play this page wrong. Note 0 is A2. */
  var SCALE = [0, 3, 5, 7, 10];
  function semis(i) { return Math.floor(i / 5) * 12 + SCALE[((i % 5) + 5) % 5]; }
  function pitch(i) { return 110 * Math.pow(2, semis(i) / 12); }
  /* One chord per site, in semitones above A2. The first note, an octave down, is the tone you feel. */
  var CHORDS = [[0, 7, 15, 22], [3, 10, 19, 24], [-2, 5, 14, 19], [5, 12, 20, 27], [-4, 3, 12, 19], [0, 12, 19, 26], [-5, 3, 10, 19]];
  /* Inside the craft the ground moves slowly under the music box: A, F, C, G. */
  var GROUND = [[0, 7, 12, 19], [-4, 3, 12, 19], [3, 10, 15, 19], [-2, 5, 10, 17]];
  var SPREAD = [-3.5, 3.5, -4.5, 4.5, -5.5, 5.5, -6.5, 6.5];

  function G(v, to) { var g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }
  function O(shape, f, to) { var o = ctx.createOscillator(); if (typeof shape === 'string') o.type = shape; else o.setPeriodicWave(shape); o.frequency.value = f; if (to) o.connect(to); return o; }
  function F(type, f, q, to) { var b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (to) b.connect(to); return b; }
  function N(to) { var s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.connect(to); return s; }
  function bake(channels, seconds, draw) {
    var o = new OfflineAudioContext(channels, Math.ceil(seconds * rate), rate); draw(o);
    return new Promise(function (ok) { o.oncomplete = function (e) { ok(e.renderedBuffer); }; o.startRendering(); });
  }

  /* ---------- the room ---------- */
  function makeNoise() { // four seconds of soft, wide noise whose end flows into its start
    var n = rate * 4 | 0, f = rate * .2 | 0, b = ctx.createBuffer(2, n, rate), c, i, k, w, x, y, z, d, raw = new Float32Array(n + f);
    for (c = 0; c < 2; c++) {
      for (x = y = z = i = 0; i < n + f; i++) { w = Math.random() * 2 - 1; x = .99765 * x + w * .099; y = .963 * y + w * .2965; z = .57 * z + w * 1.0527; raw[i] = (x + y + z + w * .1848) * .14; }
      d = b.getChannelData(c); d.set(raw.subarray(0, n));
      for (i = 0; i < f; i++) { k = i / f * Math.PI / 2; d[i] = raw[i] * Math.sin(k) + raw[n + i] * Math.cos(k); }
    }
    return b;
  }
  function makeRoom() { // long, dark and wide: the further a wall, the later and darker its answer
    var long = T.touch ? 3.6 : 5.8;
    return bake(2, long, function (o) {
      var s = o.createBufferSource(), f = o.createBiquadFilter(), g = o.createGain();
      s.buffer = noise; s.loop = true; f.type = 'lowpass'; f.Q.value = 0;
      f.frequency.setValueAtTime(5600, 0); f.frequency.exponentialRampToValueAtTime(380, long);
      g.gain.setValueAtTime(0, .024); g.gain.linearRampToValueAtTime(1, .1); g.gain.exponentialRampToValueAtTime(.0006, long);
      s.connect(f); f.connect(g); g.connect(o.destination); s.start();
    });
  }

  /* ---------- the sheet: struck things ---------- */
  function mode(o, at, f, v, rise, ring) { // one mode of a struck body; ring = seconds to fall by 60 dB, high ones are held back
    var s = o.createOscillator(), g = o.createGain(); s.frequency.value = f; g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(v / (1 + f * f / 1.5e7), at + rise); g.gain.setTargetAtTime(0, at + rise, ring / 6.9);
    s.connect(g); g.connect(o.destination); s.start(at); s.stop(at + rise + ring * 1.12); return s;
  }
  function puff(o, at, type, f, v, ring) { // the skin of a touch: a breath of noise
    var s = o.createBufferSource(), b = o.createBiquadFilter(), g = o.createGain(); s.buffer = noise; b.type = type; b.frequency.value = f; g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(v, at + .0015); g.gain.setTargetAtTime(0, at + .0015, ring / 6.9); s.connect(b); b.connect(g); g.connect(o.destination); s.start(at, Math.random() * 3); s.stop(at + ring * 1.2);
  }
  function glass(o, at, f) { // a letter: thin glass, two edges a hair apart, upper modes gone in a moment
    var r = 1.5 * Math.pow(300 / f, .3);
    mode(o, at, f * .9992, .5, .003, r); mode(o, at, f * 1.001, .36, .005, r * .85); mode(o, at, f * 2.004, .15, .003, r * .6);
    mode(o, at, f * 2.76, .17, .002, r * .34); mode(o, at, f * 4.07, .11, .0015, r * .2); mode(o, at, f * 5.4, .07, .001, r * .1); mode(o, at, f * 8.2, .04, .001, r * .05); puff(o, at, 'bandpass', 2300, .07, .02);
  }
  function moon(o, at, f) { // a moon passing: a slow music box, with a tone that blooms after the touch
    var r = 4.6 * Math.pow(262 / f, .22);
    mode(o, at, f * .9994, .36, .007, r); mode(o, at, f * 1.0007, .3, .012, r * .9); mode(o, at, f, .2, .42, r * .9);
    mode(o, at, f * 2.001, .17, .006, r * .5); mode(o, at, f * 3.004, .06, .004, r * .3); mode(o, at, f * 4.18, .05, .002, r * .13); mode(o, at, f * 6.27, .035, .001, r * .05); puff(o, at, 'lowpass', 900, .05, .04);
  }
  function drop(o, at, f) { // one sign turning into a letter: a drop on glass
    mode(o, at, f * 1.012, .6, .0008, .05 + Math.random() * .06); mode(o, at, f * 1.53, .3, .0006, .035); mode(o, at, f * .5, .16, .001, .08); puff(o, at, 'highpass', 2600, .22, .008);
  }
  function touch(o, at, f) { // a fingertip on the hull
    var s = mode(o, at, f, .8, .014, .42); s.frequency.setValueAtTime(f * 1.4, at); s.frequency.exponentialRampToValueAtTime(f, at + .09);
    mode(o, at, f * 2, .22, .01, .26); mode(o, at, f * 3.01, .08, .008, .16); puff(o, at, 'lowpass', 420, .3, .09);
  }
  function pop(o, at, f) { // a bubble: it rises as it closes
    var s = mode(o, at, f, .7, .004, .16); s.frequency.setValueAtTime(f * .55, at); s.frequency.exponentialRampToValueAtTime(f * 1.5, at + .07); puff(o, at, 'bandpass', f * 2, .08, .02);
  }
  function chirp(o, at, f) { // two quick notes upwards: something small is pleased
    [[0, 1, 1.42], [.1, 1.25, 1.9]].forEach(function (x) { var s = mode(o, at + x[0], f, .42, .012, .13); s.frequency.setValueAtTime(f * x[1], at + x[0]); s.frequency.exponentialRampToValueAtTime(f * x[2], at + x[0] + .075); });
  }
  function boing(o, at, f) { // a spring
    var s = mode(o, at, f, .6, .006, .55), i; for (i = 0; i < 9; i++) s.frequency.linearRampToValueAtTime(f * (1 + .34 * Math.exp(-i * .32) * (i % 2 ? 1 : -1)), at + .01 + i * .045);
  }
  function makeSheet() {
    var at = .05, list = [];
    function put(kind, f, long, draw) { (marks[kind] = marks[kind] || []).push({ f: f, at: at, long: long }); list.push([draw, at, f]); at += long + .06; }
    [196, 294, 440, 660, 990, 1480].forEach(function (f) { put('glass', f, 2, glass); });
    [131, 262, 523, 1047].forEach(function (f) { put('moon', f, 6.1, moon); });
    for (var i = 0; i < 8; i++) put('drop', pitch(19 + i), .22, drop);
    put('touch', 98, .6, touch); [330, 520, 820].forEach(function (f) { put('pop', f, .3, pop); }); [880, 1250].forEach(function (f) { put('chirp', f, .36, chirp); }); put('boing', 196, .7, boing);
    return bake(1, at, function (o) { list.forEach(function (x) { x[0](o, x[1], x[2]); }); });
  }
  /* A fixed set of voices: the oldest gives way softly, so no flood is ever louder or dearer than this. */
  function Choir(n, dry, wet) {
    this.v = []; this.k = 0; this.last = 0; dry = G(dry, bus); wet = G(wet, send);
    while (n--) { var g = G(0), p = ctx.createStereoPanner(); g.connect(p); p.connect(dry); p.connect(wet); this.v.push({ node: g, g: g.gain, pan: p.pan, src: null, end: 0 }); }
  }
  Choir.prototype.ring = function (kind, f, v, pan, at) {
    var list = marks[kind], m = list[0], w = this.v[this.k++ % this.v.length], t = Math.max(at || 0, ctx.currentTime), i, s, r;
    for (i = 1; i < list.length; i++) if (Math.abs(Math.log(f / list[i].f)) < Math.abs(Math.log(f / m.f))) m = list[i];
    if (w.end > t) { w.g.cancelScheduledValues(t); w.g.setTargetAtTime(0, t, .005); w.src.stop(t + .026); t += .027; }
    s = ctx.createBufferSource(); r = f / m.f; s.buffer = sheet; s.playbackRate.value = r; s.connect(w.node);
    w.g.setValueAtTime(v, t); w.pan.setValueAtTime(T.clamp(pan, -.9, .9), t); s.start(t, m.at, m.long); w.src = s; w.end = t + m.long / r;
  };

  /* ---------- what lives on: the chord, the tone you feel, the breath, the wind ---------- */
  function reed(slope, hollow) { // a soft reed; hollow = how much of the even harmonics is left
    var n = 40, a = new Float32Array(n), b = new Float32Array(n), k, v;
    for (k = 1; k < n; k++) { v = Math.pow(k, -slope) * (k % 2 ? 1 : hollow); a[k] = v * Math.cos(k * k * .8); b[k] = v * Math.sin(k * k * .8); }
    return ctx.createPeriodicWave(a, b);
  }
  function knob(name, param, v) { param.value = v; knobs[name] = { p: param, v: v }; }
  function turn(name, v, slow) { var k = knobs[name]; if (Math.abs(v - k.v) > Math.abs(k.v) * .015 + 1e-5) { k.v = v; k.p.setTargetAtTime(v, ctx.currentTime, slow); } }
  function raise() {
    var both = ctx.createChannelMerger(2), body = G(0), a = F('lowpass', 200, 1), b = F('lowpass', 200, 3, body), tide = O('sine', .083), soft = reed(1.15, .7), i, o, slow, sub, wind, breath;
    both.connect(a); a.connect(b); body.connect(bus); body.connect(send); knob('body', body.gain, 0); chord = GROUND[0];
    for (i = 0; i < 8; i++) { // four notes, each from two reeds, one per ear, that drift apart and together
      o = O(soft, 110); o.connect(G([.5, .42, .34, .24][i >> 1])).connect(both, 0, i % 2); o.detune.value = chord[i >> 1] * 100 + SPREAD[i]; voices.push(o.detune);
      if (!(i % 2)) { slow = O('sine', [.061, .087, .113, .151][i >> 1]); slow.start(); } slow.connect(G(i % 2 ? 4 : -4, o.detune)); o.start();
    }
    knob('cutA', a.frequency, 200); knob('cutB', b.frequency, 220); tide.connect(G(260, a.detune)); tide.connect(G(260, b.detune));
    sub = O(reed(2.6, 1), 55); voices.sub = sub.detune; knob('sub', sub.connect(G(0, bus)).gain, 0); sub.start();
    wind = F('bandpass', 420, .9); knob('windAt', wind.frequency, 420); knob('wind', wind.connect(G(0, bus)).gain, 0); wind.connect(G(0, send)); N(wind).start();
    breath = F('bandpass', 340, .8); o = G(.5); breath.connect(o); tide.connect(G(.42, o.gain)); knob('breath', o.connect(G(0, bus)).gain, 0); o.connect(G(.02, send)); N(breath).start(0, 2); tide.start();
  }
  function steer() { // the page only says what it wants; the instrument glides there
    var w = want, out = hero, open, fast = out ? w.speed : 0, c = out ? CHORDS[w.site] || CHORDS[5] : GROUND[ground], i, t = ctx.currentTime, cut;
    bloom += ((out ? w.open : 0) - bloom) * (out && w.open > bloom ? .4 : .045); open = bloom;   // a site opens at once and rings out slowly
    if (c !== chord) { chord = c; for (i = 0; i < 8; i++) voices[i].setTargetAtTime(c[i >> 1] * 100 + SPREAD[i], t, .28 + i * .045); voices.sub.setTargetAtTime(c[0] * 100, t, .4); }
    cut = (out ? 300 : 210) + 1500 * Math.pow(open, 1.5) + 650 * fast + wake * 900;
    turn('cutA', cut, .22); turn('cutB', cut * 1.12, .22);
    turn('body', (out ? .03 : .012) + .05 * open + .035 * fast + wake * .05, .35);
    turn('sub', (out ? .024 : .008) + .034 * open + .024 * fast + wake * .035, .4);
    turn('wind', out ? .34 * fast * fast : 0, .16); turn('windAt', 340 + 1300 * fast, .2); turn('breath', out ? .02 : .034, .8);
  }

  /* ---------- the being: a low reed, very old, sung through a mouth that glides from vowel to vowel ---------- */
  var MOUTH = { a: [560, 980, 2050, .6, .1], e: [400, 1450, 2100, .36, .09], i: [285, 1700, 2300, .24, .08], o: [410, 720, 2000, .55, .05], u: [300, 620, 1900, .4, .03] };
  function utter(words, v, at) { // each word: [vowel, seconds, semitones above A2, rest after it, stress]
    var now = ctx.currentTime, t = (at || now + .02) + .03, out = G(v, bus), mouth = G(0, out), throat = G(1), line = ctx.createConstantSource(), m = MOUTH[words[0][0]], shape = [], live = [line], i;
    if (being) being.gain.setTargetAtTime(0, now, .04); being = out; out.connect(G(.55, send));
    [O(reedy, 110, throat), O(reedy, 110, throat), O('sine', 55, G(.32, mouth))].forEach(function (o, i) { o.detune.value = [6, -7, 0][i]; line.connect(o.detune); live.push(o); });
    live.push(O('sine', 4.2, G(8, line.offset)), N(F('bandpass', 1400, 1, G(.05, mouth))));
    for (i = 0; i < 3; i++) { var f = F('bandpass', m[i], [3.6, 7, 9][i]), g = G(i ? m[i + 2] : 1, mouth); throat.connect(f); f.connect(g); shape.push(f.frequency, g.gain); }
    throat.connect(F('lowpass', 230, 0, G(.3, mouth)));
    line.offset.setValueAtTime(words[0][2] * 100 - 60, t - .03); mouth.gain.setValueAtTime(0, t - .03); live.forEach(function (o) { o.start(t - .03); });
    words.forEach(function (w, n) {
      var m = MOUTH[w[0]], d = w[1], from = t - .015, i;
      for (i = 0; i < 3; i++) { shape[i * 2].setTargetAtTime(m[i], from, .032); if (i) shape[i * 2 + 1].setTargetAtTime(m[i + 2], from, .032); }
      line.offset.setTargetAtTime(w[2] * 100, from, Math.min(.12, d * .32));
      mouth.gain.linearRampToValueAtTime(w[4], t + Math.min(.3, d * .4)); mouth.gain.linearRampToValueAtTime(w[4] * .85, t + d * .72);
      if (n === words.length - 1) { mouth.gain.linearRampToValueAtTime(0, t + d + .16); t += d + .16; } else { mouth.gain.linearRampToValueAtTime(w[3] ? 0 : .2, t + d); t += d + w[3]; if (w[3]) mouth.gain.linearRampToValueAtTime(0, t); }
    });
    live.forEach(function (o) { o.stop(t + .05); });
  }

  /* ---------- the instrument ---------- */
  function build() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}       // someone who presses play wants to hear it, also with an iPhone's silent switch on
    ctx = new Ctx(); rate = ctx.sampleRate; master = G(0); hush = G(1, master); bus = G(1, hush);
    var limit = ctx.createDynamicsCompressor(), room = ctx.createConvolver();
    limit.threshold.value = -9; limit.knee.value = 6; limit.ratio.value = 20; limit.attack.value = .002; limit.release.value = .2;
    ear = ctx.createAnalyser(); ear.fftSize = 1024; ear.smoothingTimeConstant = .72; ear.minDecibels = -92; ear.maxDecibels = -26;
    master.connect(limit); limit.connect(G(.88, ear)); ear.connect(ctx.destination);
    send = F('highpass', 130, 0); send.connect(room); room.connect(G(1, hush));
    noise = makeNoise(); reedy = reed(1.05, .85); raise();
    near = new Choir(14, 1, .5); far = new Choir(14, .7, 1); rain = new Choir(9, .8, .9);
    makeRoom().then(function (b) { room.buffer = b; return makeSheet(); }).then(function (b) { sheet = b; ready = true; if (on) greet(); });
  }
  function greet() { // an eye opening: the chord swells, the filter lifts, six notes climb out of it
    var t = ctx.currentTime + .25;
    [5, 8, 9, 11, 12, 15].forEach(function (n, i) { far.ring('moon', pitch(n), .19 - i * .018, (i % 2 ? .5 : -.5) * (1 - i / 9), t + i * .34); });
    utter([['u', .7, 0, 0, .7], ['o', .9, 0, 0, 1], ['a', 1.1, 0, 0, .8]], .2, t);
  }
  function fade(to, slow) { var t = ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setTargetAtTime(to, t, slow); }
  function set(yes) {
    if (yes && !ctx) build();
    on = S.on = yes; clearTimeout(rest);
    if (yes) { awake = true; wake = 1; ctx.resume(); fade(LOUD, .5); if (ready) greet(); }
    else { fade(0, .14); rest = setTimeout(function () { ctx.suspend(); }, 1100); }
    button.setAttribute('aria-pressed', String(on)); button.classList.add('met'); document.documentElement.classList.toggle('sounding', on);
  }
  function play() { return on && ready; }

  S = window.Sound = {
    on: false,
    letter: function (i, x) { // x (viewport px) is optional: without it the scale itself runs from left to right
      if (!play() || ctx.currentTime - near.last < .028) return; near.last = ctx.currentTime;
      var k = ((i % 26) + 26) % 26; if (k > 13) k = 26 - k;
      near.ring('glass', pitch(5 + k), .15 - k * .005, x === undefined ? (k - 6.5) / 9 : (x / T.W - .5) * 1.5);
    },
    tick: function () {
      if (!play() || ctx.currentTime < rain.last) return; rain.last = ctx.currentTime + .012 + Math.random() * .022;
      var r = Math.random(); rain.ring('drop', pitch(19 + (Math.random() * 8 | 0)), .1 + r * r * .2, Math.random() * 1.7 - .85);
    },
    note: function (i, volume) {
      if (!play() || ctx.currentTime - far.last < .05) return; far.last = ctx.currentTime;
      far.ring('moon', pitch(i), .24 * (volume === undefined ? .5 : volume), Math.sin(i * 2.4) * .45);
      if (!hero && ++rung % 5 === 0) ground = (ground + 1) % GROUND.length;
    },
    small: function (kind, i, v) { // the voices of the swarm: pop, chirp, boing
      if (!play() || ctx.currentTime - squeak < .07) return; squeak = ctx.currentTime; near.ring(kind, pitch(i), v, Math.random() * 1.2 - .6);
    },
    knock: function (speed, width) { // two pills touching: long ones are low, short ones high
      if (!play() || ctx.currentTime - near.last < .028) return; near.last = ctx.currentTime;
      near.ring('glass', pitch(Math.max(3, 17 - Math.round(width / 20))), Math.min(.16, speed * .016), Math.random() - .5);
    },
    reel: function (site, open, speed, inside) { hero = !!inside; want.site = Math.round(site) || 0; want.open = T.clamp(open || 0); want.speed = T.clamp(speed || 0); want.at = T.t; },
    pass: function (speed) { // a ring sweeping past your head
      if (!play() || ctx.currentTime < passed) return; speed = T.clamp(speed || 0); passed = ctx.currentTime + .24;
      var t = ctx.currentTime + .01, d = 1.5 - .8 * speed, mid = t + d * .42, end = t + d, p = ctx.createStereoPanner(), g = G(0, p), b = F('bandpass', 380, 1.1, g), tone = G(.34, F('lowpass', 1100, 0, g)), f = 220 * Math.pow(2, chord[0] / 12), live = [N(b)];
      p.connect(bus); p.connect(G(.7, send)); p.pan.setValueAtTime(-.95, t); p.pan.linearRampToValueAtTime(.95, end);
      g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(.08 + .22 * speed, t, d * .15); g.gain.setTargetAtTime(0, mid, d * .13);
      b.frequency.setValueAtTime(320, t); b.frequency.exponentialRampToValueAtTime(700 + 1100 * speed, mid); b.frequency.exponentialRampToValueAtTime(190, end);
      [1, 1.5, 2.01].forEach(function (n) { var o = O(reedy, f * n * 1.07, tone); o.frequency.setValueAtTime(f * n * 1.07, mid - d * .16); o.frequency.exponentialRampToValueAtTime(f * n * .84, mid + d * .24); live.push(o); });
      live.forEach(function (o) { o.start(t); o.stop(end + .4); });
    },
    speak: function (text, ms) { // ms (optional): how long the words take to appear
      var w = String(text || '').trim().split(/\s+/), asks = /\?\W*$/.test(text), n, all = 0, list, e;
      if (!play() || !w[0]) return;
      if (w.length > 13) w = w.slice(0, 9).concat(w.slice(-4)); n = w.length;
      list = w.map(function (s, i) { // one syllable per word, on the word's own vowel; long words are stressed
        var k = n > 1 ? i / (n - 1) : 1, v = (s.toLowerCase().match(/[aeiouy]/) || ['u'])[0].replace('y', 'i'), big = s.length > 5, stop = i < n - 1 && s.match(/[.,;:!?]$/);
        var d = .09 + .011 * Math.min(9, s.length), r = stop ? (/[.!?]/.test(stop[0]) ? .12 : .06) : 0; all += d + r;
        return [v, d, semis(Math.round(asks ? k * 2 : 4 - 4 * k) + (big ? 1 : 0)), r, big ? 1 : .74];
      });
      e = list[n - 1]; e[1] *= 1.7; all += e[1] * .5;
      if (asks) { e[2] = 5; e[1] *= .55; list.push([e[0], e[1] * 1.3, 12, 0, 1]); } else e[2] = 0;
      all = Math.min(ms > 300 && ms < 1950 ? ms / 1000 / all : 1, 1.95 / all); list.forEach(function (x) { x[1] *= all; x[3] *= all; }); utter(list, .31);
    },
    hover: function () { if (!play() || ctx.currentTime - touched < .08) return; touched = ctx.currentTime; near.ring('touch', 98 * Math.pow(2, ((chord[0] + 14) % 12 - 2) / 12), .22, 0); },
    /* 0 to 1.2 s the engines gather, a held breath, at 1.42 s the jump, then a tail that is gone when the craft is back */
    launch: function (ms) {
      if (!play() || ctx.currentTime < flying) return;
      var t = ctx.currentTime + .02, gone = t + 1.2, jump = t + 1.42, end = Math.max(jump + 1.4, t + (ms > 1500 ? ms / 1000 : 3.4)), i, o, g, live = []; flying = end;
      function run(o, from, to) { o.start(from); o.stop(to); return o; }
      var engine = G(0, G(1.5, bus)), rotor = G(.6, engine), spin = run(O('sine', 3, G(.36, rotor.gain)), t, gone + .1), air = F('bandpass', 170, 1.3, G(.5, engine));
      engine.connect(G(.5, send)); spin.frequency.setValueAtTime(3, t); spin.frequency.exponentialRampToValueAtTime(21, gone);
      engine.gain.setValueAtTime(0, t); engine.gain.linearRampToValueAtTime(.3, t + .45); engine.gain.linearRampToValueAtTime(1, gone - .04); engine.gain.linearRampToValueAtTime(0, gone + .05);
      [1, 2, 3, 4, 5, 6, 8, 10, 12, 16].forEach(function (n, k) { // harmonics of one low note, lit one after another while all of them climb
        g = G(0, rotor); o = run(O('sine', 55 * n, g), t, gone + .1); o.frequency.setValueAtTime(55 * n, t); o.frequency.exponentialRampToValueAtTime(82.4 * n, gone + .06);
        g.gain.setValueAtTime(0, t + k * .09); g.gain.linearRampToValueAtTime(.26 * Math.pow(n, -.8), gone);
      });
      air.frequency.setValueAtTime(170, t); air.frequency.exponentialRampToValueAtTime(2100, gone); run(N(air), t, gone + .1);
      hush.gain.cancelScheduledValues(t); hush.gain.setValueAtTime(1, gone - .02); hush.gain.linearRampToValueAtTime(.05, gone + .08); hush.gain.setValueAtTime(.05, jump - .02); hush.gain.linearRampToValueAtTime(1, jump);
      [[172, 31, 1, .36], [344, 62, .24, .2]].forEach(function (x) { // the drop, and its octave for small speakers
        g = G(0, bus); o = run(O('sine', x[0], g), jump - .01, end); o.frequency.setValueAtTime(x[0], jump); o.frequency.exponentialRampToValueAtTime(x[1], jump + .8);
        g.gain.setValueAtTime(0, jump - .01); g.gain.linearRampToValueAtTime(x[2], jump + .008); g.gain.setTargetAtTime(0, jump + .1, x[3]);
      });
      g = G(0, bus); g.connect(G(.8, send)); air = F('lowpass', 2400, 1, g); air.frequency.setValueAtTime(2400, jump); air.frequency.exponentialRampToValueAtTime(110, jump + 1.3); run(N(air), jump - .01, end);
      g.gain.setValueAtTime(0, jump - .01); g.gain.linearRampToValueAtTime(.5, jump + .03); g.gain.setTargetAtTime(0, jump + .06, .3);
      [880, 1318.5, 1568, 2093].forEach(function (f, k) { // the shimmer: four thin tones trembling at four speeds
        g = G(0, bus); g.connect(G(1, send)); o = G(.6, g); run(O('sine', 5.1 + k * 1.3, G(.4, o.gain)), jump, end + .1); run(O('sine', f, o), jump, end + .1);
        g.gain.setValueAtTime(0, jump + .05); g.gain.linearRampToValueAtTime(.05 - k * .009, jump + .5); g.gain.linearRampToValueAtTime(0, end);
      });
      for (i = 0; i < 13; i++) far.ring('glass', pitch(7 + i), .24 - i * .014, Math.sin(i * 2.4) * .85, jump + .12 + i * (end - jump - 1) / 13);
      far.ring('moon', 110, .12, 0, end);
    },
    level: function () { return loud; }
  };

  /* ---------- ear and button: one measure per frame, shared by everybody ---------- */
  var sticks = [].slice.call(button.querySelectorAll('i')), bars = [.2, .2, .2, .2], wave = new Float32Array(512), bins = new Uint8Array(64), BINS = [1, 4, 9, 20, 56];
  T.add(function (dt, t) {
    if (!awake) return;
    var i, k, v = 0, still = !on;
    ear.getFloatTimeDomainData(wave); for (i = 0; i < 512; i++) v += wave[i] * wave[i];
    v = on ? T.clamp(Math.sqrt(Math.sqrt(v / 512)) * 1.9 - .12) : 0; loud = T.damp(loud, v, v > loud ? 14 : 3.5);
    ear.getByteFrequencyData(bins);
    for (i = 0; i < sticks.length && i < 4; i++) {
      for (v = 0, k = BINS[i]; k < BINS[i + 1]; k++) v += bins[k];
      v = on ? .2 + .8 * T.clamp(v / (BINS[i + 1] - BINS[i]) / 210) : .2;
      if (Math.abs(v - bars[i]) > .012) { still = false; bars[i] = T.damp(bars[i], v, 12); sticks[i].style.transform = 'scaleY(' + bars[i].toFixed(3) + ')'; }
    }
    if (on && t - steered > .07) { steered = t; wake *= .955; steer(); }
    if (still && loud < .004) { awake = false; loud = 0; }
  }, 5);
  button.addEventListener('click', function () { set(!on); });
  document.addEventListener('visibilitychange', function () {
    if (!ctx || !on) return; clearTimeout(rest);
    if (document.hidden) { fade(0, .05); rest = setTimeout(function () { ctx.suspend(); }, 260); } else { ctx.resume(); fade(LOUD, .3); }
  });
  /* Every press climbs the scale; a lens or a link answers the hand that comes near. */
  document.addEventListener('click', function (e) { if (play() && e.target.closest('a,button') && !e.target.closest('#sound,#send')) near.ring('glass', pitch(7 + presses++ % 9), .11, (e.clientX / T.W - .5) || 0); });
  var over = null;
  document.addEventListener('pointerover', function (e) {
    if (!on || e.pointerType === 'touch') return;
    var el = e.target.closest ? e.target.closest('a,button') : null; if (el && el !== over) S.hover(); over = el;
  }, { passive: true });
  /* the assistant speaks its answers */
  new MutationObserver(function (ms) {
    ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.classList && n.classList.contains('bot') && !n.classList.contains('wait')) S.speak(n.textContent, +n.dataset.ms || undefined); }); });
  }).observe(document.getElementById('log'), { childList: true });
})();
