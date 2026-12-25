/* The assistant: a swarm of small metal balls with one mind, and the pointer's best friend: wherever nobody asks it anything, it goes
   along with the pointer and plays (play.js). By the chat's heading it circles itself; when you come to the chat it flows down
   to you, runs round the box while you type, laps your question to read it, loops while it thinks, writes the answer along its lines,
   and then takes a shape that says how it feels about it. Drawn by the same sheet as the pointer (alive.js), so the two can touch. */
(function () {
  var A = window.Alive, T = window.Tick, root = document.documentElement; if (!A) return;
  var $ = function (id) { return document.getElementById(id); }, sec = $('ask'), log = $('log'), bar = $('nav'), form = $('askform'), input = $('askin');
  var nest = document.createElement('div'); nest.className = 'nest'; nest.setAttribute('aria-hidden', 'true'); sec.querySelector('.head').append(nest);
  var small = T.W < 761, N = small ? 18 : 30, crew = N, from = N, was = 0, P = window.Play, seen = new Map(), R = small ? 3.6 : 4.7, balls = [], i;
  for (i = 0; i < N; i++) balls.push({ x: 0, y: 0, vx: 0, vy: 0, r: 0, z: 10, m: 4, heat: 0, hot: 0, free: 0, fall: 0, a: Math.random(), p: Math.random() * 6.28, q: .74 + Math.random() * .56, s: Math.random() < .75 ? 1 : -1 });
  var home = { x: 0, y: 0, r: 100 }, area = { a: 0, b: 0 }, air = [1, 1, 1], placed = false, met = false, stale = true;
  var state = { name: 'home', t: 0 }, before = state, bubble = log.querySelector('.bot'), told = null, words = [], lead = .24, pace = .05, mood = 'smile', hold = 0;
  var focused = false, typed = -99, used = -99, run = 0, key = 0, o = [0, 0, 0, 0, 0, 0], q = [0, 0, 0, 0, 0, 0];
  if (!T.reduce) root.classList.add('swarming');

  T.measure(function () { var b = T.box(nest), s = T.box(sec); home.x = b.x + b.w / 2; home.y = b.y + b.h / 2; home.r = b.w * .3; area.a = s.y; area.b = s.y + s.h; air = METAL.around(sec); stale = true; });
  function rect(el) { var r = seen.get(el), b; if (!r) { b = el.getBoundingClientRect(); seen.set(el, r = { x: b.left, y: b.top + T.y, w: b.width, h: b.height }); } return r; }      // read once a frame
  function go(name) { if (state.name === name) return; before = state; state = { name: name, t: T.t }; }
  function hop(v) { balls.forEach(function (b, i) { b.vy -= v * (.5 + (i * 7 % 5) * .2); b.vx += ((i * 3 % 5) - 2) * v * .12; }); }

  /* ---------- the shapes it answers with: strokes in a square from -1 to 1 ---------- */
  function arc(x, y, rx, ry, a, b) { var p = [], i; for (i = 0; i <= 28; i++) { var t = (a + (b - a) * i / 28) * .0174533; p.push([x + Math.cos(t) * rx, y + Math.sin(t) * ry]); } return p; }
  var SHAPES = {
    rupee: [[[-.6, -.85], [.6, -.85]], [[.6, -.42], [-.6, -.42]], [[-.6, .02]].concat(arc(-.08, -.42, .44, .44, 90, -90)), [[-.5, .06], [.42, .95]]],
    percent: [arc(-.5, -.5, .27, .27, 0, 360), [[.62, -.8], [-.62, .8]], arc(.5, .5, .27, .27, 0, 360)],
    tick: [[[-.8, .05], [-.25, .62], [.85, -.68]]],
    half: [arc(-.08, 0, .8, .8, 90, 270).concat([[-.08, .8]]), arc(.08, 0, .8, .8, -90, 90).concat([[.08, -.8]])],
    clock: [arc(0, 0, .88, .88, 0, 360)],
    loop: [arc(0, 0, .75, .75, -40, 262), [[-.5, -1.12], [-.02, -.75], [-.5, -.36]]],
    up: [[[0, .85], [0, -.8]], [[-.6, -.2], [0, -.84], [.6, -.2]]],
    lens: [arc(-.2, -.2, .56, .56, 45, 405), [[.24, .24], [.88, .88]]],
    chat: [arc(-.6, -.42, .28, .28, 180, 270).concat(arc(.6, -.42, .28, .28, 270, 360), arc(.6, .2, .28, .28, 0, 90), [[-.2, .48], [-.55, .9], [-.55, .48]], arc(-.6, .2, .28, .28, 90, 180), [[-.88, -.42]]), [[-.42, -.1], [-.4, -.1]], [[0, -.1], [.02, -.1]], [[.42, -.1], [.44, -.1]]],
    house: [[[-.92, .02], [0, -.8], [.92, .02]], [[-.64, .02], [-.64, .82], [.64, .82], [.64, .02]]],
    chart: [[[-.9, .7], [-.35, .1], [.08, .4], [.82, -.66]], [[.28, -.72], [.86, -.72], [.86, -.14]]],
    gem: [[[-.9, -.28], [-.45, -.75], [.45, -.75], [.9, -.28], [0, .85], [-.9, -.28]], [[-.9, -.28], [.9, -.28]]],
    eye: [arc(0, .62, 1.12, 1.12, 214, 326).concat(arc(0, -.62, 1.12, 1.12, 34, 146)), arc(0, 0, .2, .2, 0, 360)],
    heart: [(function () { var p = [], i, t; for (i = 0; i <= 40; i++) { t = i / 40 * 6.2832; p.push([Math.pow(Math.sin(t), 3) * .95, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17]); } return p; })()],
    smile: [[[-.4, -.55], [-.4, -.28]], [[.4, -.55], [.4, -.28]], arc(0, -.02, .78, .74, 165, 15)],
    what: [arc(0, -.42, .5, .46, 185, 400).concat([[.02, .12], [0, .34]]), [[0, .86], [.02, .86]]],
    hi: [[[-.85, -.72], [-.85, .72]], [[-.7, 0], [-.16, 0]], [[0, -.72], [0, .72]], [[.72, -.72], [.72, .72]]],
    down: [[[0, -.85], [0, .8]], [[-.6, .2], [0, .84], [.6, .2]]],
    three: [arc(-.04, -.42, .5, .43, -155, 84).concat(arc(-.04, .43, .56, .45, -84, 155))],
    two: [arc(-.02, -.38, .53, .47, -165, 38).concat([[-.55, .86], [.58, .86]])],
    one: [[[-.36, -.5], [.08, -.86], [.08, .86]]]
  };
  var ABOUT = { 'Website prices': 'rupee', GST: 'percent', 'Online payments': 'tick', 'Payment terms': 'half', Timeline: 'clock', 'Domain and maintenance': 'loop', 'Moving up a plan': 'up', 'Being found on Google': 'lens', 'AI assistant': 'chat',
    'Essential plan': 'house', 'Growth plan': 'chart', 'Premium plan': 'gem', 'Past work': 'eye', 'Talking to Sameer': 'heart', hello: 'smile', lost: 'what' }, dots = {};
  /* one place for every ball, spread evenly along the strokes; loose tells how far apart that leaves them */
  function spread(name) {
    if (dots[name]) return dots[name];
    var long = SHAPES[name].map(function (s) { for (var l = 0, i = 1; i < s.length; i++) l += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); return Math.max(l, .12); }), all = long.reduce(function (a, b) { return a + b; }), n = name === 'clock' ? N - 5 : N, left = n, out = [];
    SHAPES[name].forEach(function (s, k) {
      var many = k === long.length - 1 ? left : Math.max(1, Math.round(n * long[k] / all)), shut = Math.hypot(s[0][0] - s[s.length - 1][0], s[0][1] - s[s.length - 1][1]) < .02 && long[k] > .5, j, d, i; many = Math.min(many, left); left -= many;
      for (j = 0; j < many; j++) { d = long[k] * (many < 2 ? 0 : j / (shut ? many : many - 1)); for (i = 1; i < s.length - 1; i++) { var l = Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); if (d <= l) break; d -= l; } l = Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]) || 1; d = Math.min(1, d / l); out.push([s[i - 1][0] + (s[i][0] - s[i - 1][0]) * d, s[i - 1][1] + (s[i][1] - s[i - 1][1]) * d]); }
    });
    out.loose = all / n; return dots[name] = out;
  }
  function act(name, i, t) {                                                 // where ball i belongs in the shape, t seconds after it was struck
    var p = spread(name)[i], x, y, r = 1, a, pop = 1 + .3 * Math.exp(-5 * t) * Math.cos(15 * t);
    if (!p) { a = i - (N - 5); x = t * (1 + 5 * Math.exp(-t * .7)); if (a < 2) { a = (a + 1) * .24; x = x / 12 - .6; } else a = (a - 1) * .2; return [Math.sin(x) * a, -Math.cos(x) * a, 1]; }        // the hands of the clock
    x = p[0]; y = p[1];
    if (name === 'rupee' || name === 'percent') x *= Math.cos(6.2832 * Math.pow(1 - T.clamp(t / 1.3), 2) * 1.5);                         // a coin that spins and settles
    else if (name === 'half') x += (x < 0 ? -1 : 1) * .16 * Math.abs(Math.sin(t * 3.2));
    else if (name === 'loop') { a = t * 2.6; r = x; x = x * Math.cos(a) - y * Math.sin(a); y = r * Math.sin(a) + y * Math.cos(a); r = 1; }
    else if (name === 'down') y += .26 * Math.abs(Math.sin(t * 4.2));
    else if (name === 'hi') y -= .16 * Math.pow(Math.max(0, Math.sin(t * 5 - x * 1.3)), 3);
    else if (name === 'up') y -= .26 * Math.abs(Math.sin(t * 4.2));
    else if (name === 'lens') { x += .2 * Math.cos(t * 3.4); y += .15 * Math.sin(t * 3.4); }
    else if (name === 'chart') y = .7 + (y - .7) * T.smooth(t / .8);
    else if (name === 'gem') r = 1 + .7 * Math.pow(Math.max(0, Math.sin(t * 5 - (x + y) * 1.6)), 8);
    else if (name === 'eye') { a = Math.pow(Math.max(0, Math.sin(t * 2.3)), 24); if (Math.hypot(x, y) < .3) x += .34 * T.clamp(Math.sin(t * 2.4) * 3, -1, 1); y *= 1 - .92 * a; }
    else if (name === 'heart') pop = 1 + .16 * Math.pow(Math.max(0, Math.sin(t * 6)), 6) + .1 * Math.pow(Math.max(0, Math.sin(t * 6 - 1.1)), 6);
    else if (name === 'smile') { if (x > .3 && y < -.2) y = -.41 + (y + .41) * (1 - Math.pow(Math.max(0, Math.sin(t * 2.6 - .8)), 14)); y += .06 * Math.sin(t * 5); }
    else if (name === 'chat' && i >= N - 3) y -= .16 * Math.pow(Math.max(0, Math.sin(t * 6 - (i - N) * .9)), 2);
    else if (name === 'what') { a = .16 * Math.sin(t * 4.4); r = x; x = x * Math.cos(a) - y * Math.sin(a); y = r * Math.sin(a) + y * Math.cos(a); r = 1; }
    return [x * pop, y * pop, r];
  }

  /* ---------- where it sits in the chat: beside the newest answer, or on its corner when there is no room ---------- */
  var seat = { x: 0, y: 0, s: 40 };
  function sit() {
    var b = rect(bubble), l = rect(log), free = l.x + l.w - b.x - b.w, x, y, s;
    if (free > 112) { s = Math.min(52, free * .4); x = b.x + b.w + Math.min(s + 34, free / 2); y = b.y + Math.min(b.h / 2, 74); }
    else { s = small ? 24 : 27; x = b.x + s + 10; y = b.y - s - 1; }
    seat.x = x; seat.s = s; seat.y = T.clamp(y, l.y + s, l.y + l.h - s);
  }

  /* ---------- every formation gives ball i a place: x, y, size, height above the page, how hard it is pulled there, how readily it melts ---------- */
  var FORM = {
    home: function (i, t) {
      var g = home.r, c = i < 4, k = c ? (i + .5) / 4 : (i - 3.5) / (crew - 4), y = 1 - 2 * k, w = Math.sqrt(1 - y * y), a = i * 2.39996 + T.t * (c ? 1.3 : .55 + .1 * (i % 3)), d = c ? .2 : .72 + .26 * Math.sin(i * 1.7 + T.t * .8), X = Math.cos(a) * w * d, Z = Math.sin(a) * w * d, Y = y * d, s = Math.max(.34, g / 150), tilt = .42;
      var dx = T.pointer ? T.clamp((T.px - home.x) / 900, -1, 1) : 0, dy = T.pointer ? T.clamp((T.py + T.y - home.y) / 700, -1, 1) : 0;
      o[0] = home.x + (X * Math.cos(tilt) - Y * Math.sin(tilt)) * g + dx * (18 + 16 * Z); o[1] = home.y + (X * Math.sin(tilt) + Y * Math.cos(tilt)) * g * .96 + dy * (18 + 16 * Z) + Math.sin(T.t * 1.1) * 6 * s;
      o[2] = (c ? 31 : (9 + i * 5 % 7) * (1 + .34 * Z)) * s; o[3] = (34 + 26 * Z) * Math.max(.5, s); o[4] = 80; o[5] = (c ? 15 : 7) * Math.max(.5, s);
    },
    perch: function (i, t) {
      var a = i * 2.39996 + T.t * .9, d = Math.sqrt(i + .3) * R * 1.42 * (1 + .1 * Math.sin(T.t * 2.3 + i)), s = small ? .8 : 1;
      o[0] = seat.x + Math.cos(a) * d * s; o[1] = seat.y + Math.sin(a) * d * s * .94 + Math.sin(T.t * 1.7) * 3; o[2] = R * (1.18 - .018 * i); o[3] = 12 + 4 * Math.sin(T.t * 1.9 + i); o[4] = 95; o[5] = 3;
    },
    listen: function (i, t) {
      var b = rect(form), p = A.rim(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, b.h / 2, 999, run - i * (R * 2 + 1.5));
      o[0] = p[0]; o[1] = p[1] + Math.sin(T.t * 9 - i * .7) * 1.4 * (1 + key * 2); o[2] = R * (1.3 - .7 * i / N) * (1 + .25 * key * Math.max(0, Math.sin(T.t * 16 - i * .8))); o[3] = 6; o[4] = 210; o[5] = 3.2;
    },
    read: function (i, t) {
      var b = rect(told || form), w = b.w / 2 + 3, h = b.h / 2 + 3, all = A.rim.round(w, h, 30), p = A.rim(b.x + b.w / 2, b.y + b.h / 2, w, h, 30, all * (.55 + 1.15 * T.smooth(t / .62)) - i * R * 2.2);
      o[0] = p[0]; o[1] = p[1]; o[2] = R * (1.25 - .6 * i / N); o[3] = 7; o[4] = 260; o[5] = 3;
    },
    think: function (i, t) {
      var b = rect(told || log), a = T.t * 3.1 + i * 6.2832 / N, s = small ? .74 : 1;
      o[0] = b.x + 62 * s + Math.sin(a) * 48 * s; o[1] = b.y + b.h / 2 + Math.sin(a) * Math.cos(a) * 40 * s; o[2] = R * (1 + .32 * Math.sin(a * 2 + T.t * 4)); o[3] = 9 + 6 * Math.cos(a); o[4] = 200; o[5] = 3.4;
    },
    write: function (i, t) {
      if (!words.length) return FORM.perch(i, t);
      var b = rect(told), at = (t - lead - i * .0135) / pace, k = Math.max(0, Math.min(words.length - 1, Math.floor(at))), w = words[k], f = T.clamp(at - k);
      o[0] = b.x + w[0] + w[2] * f + (at < 0 ? at * 9 : 0); o[1] = b.y + w[1] + Math.sin(T.t * 15 - i * .65) * 2; o[2] = R * (1.35 - .85 * i / N); o[3] = 7; o[4] = 420; o[5] = 3.4;
    },
    react: function (i, t) { var p = act(mood, i, t), s = seat.s; s = Math.min(s, 11.5 / spread(mood).loose); o[0] = seat.x + p[0] * s; o[1] = seat.y + p[1] * s; o[2] = R * T.clamp(spread(mood).loose * s * .55 / R, .95, 1.36) * p[2]; o[3] = 11; o[4] = 170; o[5] = 2.6; }
  };
  var STREAM = { home: .026, perch: .012, listen: .014, read: .006, think: .008, write: .004, react: .007 };

  /* ---------- what it does now ---------- */
  function decide(dt) {
    var l = rect(log), y = l.y - T.y, t = T.t - state.t, name = state.name; key = T.damp(key, 0, 5); run += (34 + 420 * key) * dt;
    if (name === 'write') { if (t > lead + words.length * pace + .25) { go('react'); hold = T.t + 3; } return; }
    if (name === 'react') { used = T.t; if (T.t > hold) go('perch'); return; }
    if (name === 'read' || name === 'think') { if (t > 8) go('perch'); return; }                // nothing is ever left hanging
    go(focused && T.t - typed < 6 ? 'listen' : y < T.H * .82 && y + l.h > T.H * .15 && (home.y - T.y < T.H * .13 || T.t - used < 30) ? 'perch' : P && P.born && (home.y < T.y - 40 || home.y > T.y + T.H + 40) ? 'play' : 'home');
  }

  T.add(function (dt) {
    if (T.tired) { root.classList.remove('swarming'); return; }
    var near = area.b > T.y - 60 && area.a < T.y + T.H + 40; if (!near && !(P && P.born)) { placed = false; return; } seen.clear();
    if (T.reduce) { if (!stale) return; stale = false; A.colour(air); balls.forEach(function (b, i) { FORM.home(i, 2); A.ball(o[0], o[1], o[2], o[5], o[3]); }); return; }
    if (near) decide(dt); else go('play');
    var playing = state.name === 'play', scouts = !T.touch && P && P.born && A.me.here && (state.name === 'home' || state.name === 'perch');      // a few always stay with the pointer
    from = playing ? 0 : scouts ? N - 9 : N; crew = from || N; A.lay(T.touch && !playing); if (A.page) A.colour(air); if (state.name === 'perch' || state.name === 'react' || before.name === 'perch') sit();
    var me = A.me, mx = me.x, my = me.y + T.y, since = T.t - state.t, steps = Math.ceil(dt / .012), h = dt / steps, off = A.page ? 0 : T.y, lag = (STREAM[state.name] || 0) * (state.name === 'home' || before.name === 'home' ? 2 : 1), n;
    if (T.touch && !playing) A.seat = state.name === 'home' ? { x: home.x, y: home.y - T.y } : { x: seat.x, y: seat.y - T.y };
    if (from < N) { var team = balls.slice(from); team.forEach(function (b) { b.hot = 0; }); P.step(dt, team); A.pals = team; } else A.pals = [];
    var gone = T.y - was, loud = window.Sound && Sound.on ? 1 + .2 * Sound.level() : 1; was = T.y;
    for (n = 0; n < N; n++) {
      var b = balls[n], late = since < n * lag, dx, dy, d, sway;
      o[6] = 1.42;
      if (n >= from) { P.place(n - from, o, b); o[1] += T.y; if (Math.abs(gone) < 900) b.y += gone * .9; }        // with the pointer they ride along when the page scrolls, and trail a little
      else { b.hot = 0; if (late && FORM[before.name]) FORM[before.name](n, T.t - before.t); else FORM[state.name](n, Math.max(0, since - n * lag * (state.name === 'write' ? 0 : 1))); }
      if (!placed) { b.x = o[0]; b.y = o[1]; b.r = o[2]; b.z = o[3]; b.m = o[5]; b.vx = b.vy = 0; if (playing) { b.x = me.x; b.y = my; b.r = 0; b.vx = Math.cos(n * 2.4) * 700; b.vy = Math.sin(n * 2.4) * 700; b.free = .16; } else if (!met) { b.y = Math.max(area.a, T.y) - 60 - n * 22; b.x += (n * 7 % 9 - 4) * 22; } }      // the first time, it rains in from above
      dx = o[0] - b.x; dy = o[1] - b.y; d = Math.hypot(dx, dy); if (d > 60 && (n < from || d > 150)) { sway = Math.min(80, d * .24) * Math.sin(T.t * 3 + n * .34); o[0] -= dy / d * sway; o[1] += dx / d * sway; }       // far to go: it swerves together, like starlings
      for (var s = steps, k = o[4], c = o[6] * Math.sqrt(k); s--;) {
        if (b.free > 0) { b.free -= h; b.vy += b.fall * h; b.x += b.vx * h; b.y += b.vy * h; continue; }
        var ax = (o[0] - b.x) * k - b.vx * c, ay = (o[1] - b.y) * k - b.vy * c, ex, ey, e, f;
        if (me.on && n < from) { ex = mx - b.x; ey = my - b.y; e = Math.hypot(ex, ey) || 1; if (e < 150) { f = Math.pow(1 - e / 150, 2) * (e < 16 ? -1 : 1) * 60 * k; ax += (ex * .85 - ey * .5) / e * f; ay += (ey * .85 + ex * .5) / e * f; } }       // the pointer is its kind: they are drawn to it and circle it
        b.vx += ax * h; b.vy += ay * h; b.x += b.vx * h; b.y += b.vy * h;
      }
      if (!A.page && !bar.classList.contains('hide')) o[2] *= T.clamp((b.y - T.y - 58) / 46);           // it slips under the bar at the top, not over it
      if (n >= from) o[2] *= P.cover(b.x, b.y - T.y); b.heat = T.damp(b.heat, b.hot, 7); if (b.heat < .05) b.heat = 0;
      b.r = T.damp(b.r, o[2] * loud, 11); b.z = T.damp(b.z, o[3], 7); b.m = T.damp(b.m, o[5], 7);
      var v = Math.hypot(b.vx, b.vy), z = Math.min(1.6, v * .0011), l = b.r * z / (v || 1);                                // quick ones are drawn out along their way
      A.limb(b.x - b.vx * l, b.y - b.vy * l - off, b.x, b.y - off, b.r * (1 - .3 * Math.min(1, z)), b.r, b.m, b.z, b.heat);
    }
    placed = met = true;
  }, 12);

  /* ---------- what it hears ---------- */
  input.addEventListener('focus', function () { focused = true; typed = T.t; });
  input.addEventListener('blur', function () { focused = false; });
  input.addEventListener('input', function () { typed = T.t; key = Math.min(1, key + .55); });
  $('chips').addEventListener('pointerover', function (e) { if (e.pointerType !== 'touch' && e.target.closest('button')) hop(150); });
  nest.addEventListener('click', function () { balls.forEach(function (b, i) { var a = i * 2.39996, v = 700 + i * 31 % 500; b.vx += Math.cos(a) * v; b.vy += Math.sin(a) * v; }); A.jolt(1); if (!T.touch) input.focus({ preventScroll: true }); if (window.Sound) Sound.hover(); });

  if (P) P.draw = function (name, i, many, t) { return act(name, Math.floor(i * N / many), t); };
  window.Swarm = {
    ready: function () { return root.classList.contains('swarming'); },
    playing: function () { return state.name === 'play' && placed; },
    read: function (el) { told = el; used = T.t; before = state; state = { name: 'read', t: T.t }; },
    think: function (el) { told = el; go('think'); },
    /* sets the words so that each appears as the swarm runs past it; gives back how long that takes, in ms */
    write: function (el, text) {
      var list = text.split(' '); pace = T.clamp(1.9 / list.length, .034, .075); el.classList.add('say'); el.style.setProperty('--lead', lead + 's'); el.style.setProperty('--pace', pace + 's');
      list.forEach(function (w, i) { var s = document.createElement('span'); s.textContent = w; s.style.setProperty('--n', i); if (i) el.append(' '); el.append(s); });
      return Math.round((lead + list.length * pace) * 1000);
    },
    say: function (el, about) {
      told = bubble = el; mood = ABOUT[about] || 'what'; words = [].map.call(el.children, function (s) { return [s.offsetLeft, s.offsetTop + s.offsetHeight * .98, s.offsetWidth]; }); go('write');
    }
  };
})();
