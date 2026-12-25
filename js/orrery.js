/* The orrery: fourteen things a plan can hold, moving round the craft on three inclined orbits. It is a clockwork and a music box:
   Kepler sets the pace, a hand can turn the works, and every word rings its own note as it passes the front. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, T = window.Tick, TAU = Math.PI * 2, FRONT = Math.PI / 2;
  var sky = $('orrery'), core = sky.querySelector('.seat'), send = $('send'), lines = document.createElement('canvas'), still = T.reduce && T.W <= 760;
  /* r: radius. open, lean: how this orbit differs from the common plane. first: seconds until its first word is in front. notes: in the order they ring */
  var ORBITS = [
    { r: .47, open: 1.22, lean: .55, first: 7.5, notes: [13, 15, 11] },
    { r: .73, open: 1, lean: 1, first: 4.6, notes: [8, 9, 6, 10, 7] },
    { r: 1, open: .88, lean: 1.2, first: 2.2, notes: [0, 3, 1, 4, 2, 5] }
  ];
  var YEAR = 84, GATHER = 1.2, JUMP = 1.42;                                // seconds
  var top = 1e9, left = 0, wide = 0, tall = 0, cx = 0, cy = 0, U = 0, open = 0, lean = 0, near = 1, eye = 2.6, roof = 0, loose = false, phone = false, texts = [];
  var clock = 0, out = 0, away = -1, hidden = false, slow = 1, focus = 0, v = 0, lit = null, held = false, pull = 0, hx = 0, moved = 0, fx = -1e4, fy = 0, busy = false, back;
  var X = 0, Y = 0, S = 0, Z = 0, NX = 0, NY = 0, LEN = 0, LX = 0, LY = 0, spans = [].slice.call($('moons').children), moons = [];

  ORBITS.forEach(function (o) {
    o.turn = Math.pow(o.r, -1.5); o.w = o.h = 0;
    o.notes.forEach(function (note, n) {
      var m = { el: spans[moons.length], glint: document.createElement('i'), o: o, note: note, a: FRONT - TAU / YEAR * o.turn * o.first - n / o.notes.length * TAU,
        w: 0, h: 0, x: 0, y: 0, lx: 0, ly: 0, nx: 0, ny: 0, len: 0, s: 1, z: 0, fade: 1, light: 0, lap: null, hit: 0, glow: 0, op: -1, gop: -1 };
      moons.push(m);
    });
  });
  function aim(o, flat) { var a = open * o.open * (1 - .95 * flat), b = lean * o.lean * (1 - flat); o.sa = Math.sin(a); o.ca = Math.cos(a); o.sb = Math.sin(b); o.cb = Math.cos(b); }
  /* a point of an orbit, seen in perspective: X Y in px from the middle, S its size, Z how near (-1..1), NX NY the way out, LEN how fast it seems to go */
  function place(o, th, r) {
    var s = Math.sin(th), c = Math.cos(th), p = eye / (eye - r * s * o.ca), q = p * p * r * o.ca * c / eye, x = r * c * p, y = r * s * o.sa * p, dx = r * (c * q - s * p), dy = r * o.sa * (c * p + s * q);
    X = U * (x * o.cb - y * o.sb); Y = U * (x * o.sb + y * o.cb); S = p / near; Z = s;
    LEN = Math.sqrt(dx * dx + dy * dy) || 1e-6; NX = (dx * o.sb + dy * o.cb) / LEN; NY = (dy * o.sb - dx * o.cb) / LEN; LEN /= r * p + 1e-6;
  }
  /* the middle of a word of this size: always on the outer side of its orbit, just clear of the line. The soft corner keeps its path smooth. */
  function hang(w, h) { var d = 13 * S + (Math.sqrt(NX * NX + .004) * w + Math.sqrt(NY * NY + .004) * h) * S / 2; LX = X + NX * d; LY = Y + NY * d; }

  /* ---------- the layout: the only place that reads the page ---------- */
  function clash() { // would any word, anywhere on its orbit, leave the room (1: sideways, 2: up or down) or touch the text (2)?
    var k, a, i, o, w, h, x, y, b;
    for (k = 2; k >= 0; k--) {
      o = ORBITS[k]; aim(o, 0); if (k === 2) near = eye / (eye - o.ca);
      for (a = 0; a < 72; a++) {
        place(o, a / 72 * TAU, o.r); hang(o.w, o.h); w = o.w * S / 2 + 10; x = cx + LX; y = cy + LY; h = o.h * S / 2 + 8;
        if (!loose && (x - w < 0 || x + w > wide)) return 1;
        if (y - h < roof || y + h > tall - 12) return 2;
        for (i = 0; i < texts.length; i++) { b = texts[i]; if (x + w > b.l - 12 && x - w < b.r + 12 && y + h > b.t - 12 && y - h < b.b + 12) return 2; }
      }
    }
    return 0;
  }
  function inkOf(el) { var g = document.createRange(), b; g.selectNodeContents(el); b = g.getBoundingClientRect(); return { l: b.left - left, r: b.right - left, t: b.top + window.scrollY - top, b: b.bottom + window.scrollY - top }; }
  function draw() { // three seams of light, widest in front, gone behind the craft: drawn once, then only transformed
    var N = 150, k, i, o, a, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, P = [], dpr = Math.min(2, window.devicePixelRatio || 1), c = lines.getContext('2d'), q, dx, dy, d, w;
    for (k = 0; k < 3; k++) for (o = ORBITS[k], aim(o, 0), P[k] = [], i = 0; i <= N; i++) { a = FRONT + (i / N * 2 - 1) * Math.PI * .84; place(o, a, o.r); P[k].push([X, Y, S * Math.pow(Math.cos((i / N * 2 - 1) * FRONT), 1.5)]); x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
    x0 -= 4; y0 -= 4; lines.width = (x1 - x0 + 4) * dpr; lines.height = (y1 - y0 + 4) * dpr; lines.style.width = lines.width / dpr + 'px'; lines.style.height = lines.height / dpr + 'px';
    lines.x = cx + x0; lines.y = cy + y0; lines.was = 0; lines.style.transformOrigin = -x0 + 'px ' + -y0 + 'px'; c.scale(dpr, dpr); c.translate(-x0, -y0); c.fillStyle = 'rgba(238,243,236,.62)';
    for (k = 0; k < 3; k++) {
      q = P[k]; c.beginPath();
      for (d = 1; d > -2; d -= 2) for (i = d > 0 ? 0 : N; i >= 0 && i <= N; i += d) {
        dx = q[Math.min(N, i + 1)][0] - q[Math.max(0, i - 1)][0]; dy = q[Math.min(N, i + 1)][1] - q[Math.max(0, i - 1)][1]; w = q[i][2] * .85 * d / Math.sqrt(dx * dx + dy * dy); c.lineTo(q[i][0] - dy * w, q[i][1] + dx * w);
      }
      c.fill();
    }
  }
  function measure() {
    var s = T.box(sky), c = T.box(core), i, m, bad, tries = 0;
    top = s.y; left = s.x; wide = s.w; tall = s.h; cx = c.x + c.w / 2 - left; cy = c.y + c.h / 2 - top;
    ORBITS.forEach(function (o) { o.w = o.h = 0; });
    for (i = 0; i < 14; i++) { m = moons[i]; m.w = m.el.offsetWidth; m.h = m.el.offsetHeight; m.o.w = Math.max(m.o.w, m.w); m.o.h = m.h; }
    /* a landscape screen holds the whole system; an upright one is smaller than the system, and words fade as they leave it */
    loose = wide < tall * 1.05 && !T.reduce; phone = wide <= 760; roof = phone ? 4 : 84; eye = phone ? 3.3 : 2.6;
    texts = phone ? [] : [inkOf($('launchH')), inkOf(sky.parentNode.querySelector('.go p')), inkOf(sky.parentNode.querySelector('.acts'))];
    U = Math.min(wide * (loose ? .635 : .42), 820); open = 1; lean = -.2;
    while (tries++ < 90 && (bad = clash())) { if (bad === 1) U *= .98; else open = Math.max(.14, open * .965); }
    draw();
    if (T.reduce) rest();
  }

  /* ---------- drawing one moment ---------- */
  function show(flat, gone, tail) { // flat: 0 on their orbits, 1 in the craft's plane. gone: 0..1 stretching away. tail: how far speed draws the light out
    var i, j, m, n, o, e, r, c, k, ship = window.Flight && Flight.craft, sx = 0, sy = 0, sr = 0, gx, gy, w, y;
    for (i = 0; i < 3; i++) { o = ORBITS[i]; aim(o, flat); o.e = T.smooth((out - .25 * (2 - i)) / 3.2); }
    if (ship && ship.r > 1) { sx = ship.x - left - cx; sy = ship.y + T.y - top - cy; sr = ship.r * 1.66; }                 // its two rings included
    for (i = 0; i < 14; i++) {
      m = moons[i]; o = m.o; place(o, m.a + clock * o.turn, o.r * o.e * (1 - .4 * flat)); hang(m.w, m.h);
      m.x = X; m.y = Y; m.lx = LX; m.ly = LY; m.nx = NX; m.ny = NY; m.len = LEN; m.s = S; m.z = Z; m.fade = 1;
      e = (Z + 1) / 2; m.light = (.27 + .6 * e * e * (3 - 2 * e)) * T.smooth((o.e - .1) / .55);
      if (sr && Z < .1) { // the craft hides what passes behind it
        gx = Math.abs(LX - sx) - sr - m.w * S * .3; gy = Math.abs(LY - sy) - sr * .82 - m.h * S * .5; m.light *= 1 - (1 - T.smooth(gx / (sr * .4) + .5)) * (1 - T.smooth(gy / (sr * .22) + .5)) * T.smooth((.1 - Z) / .3);
      }
    }
    for (i = 0; i < 13; i++) for (j = i + 1; j < 14; j++) { // where two words would lie on each other, the nearer one eclipses the further
      m = moons[i]; n = moons[j]; if (n.z * n.o.r + (n === lit ? 9 : 0) > m.z * m.o.r + (m === lit ? 9 : 0)) { m = moons[j]; n = moons[i]; }
      gy = Math.abs(m.ly - n.ly) - (m.h * m.s + n.h * n.s) * .5; if (gy > 16) continue;
      gx = Math.abs(m.lx - n.lx) - (m.w * m.s + n.w * n.s) * .5; if (gx > 80) continue;
      n.fade = Math.min(n.fade, 1 - (1 - T.smooth((gx - 8) / 72)) * (1 - T.smooth((gy + 1) / 17)));
    }
    for (i = 0; i < 14; i++) {
      m = moons[i]; w = m.w * m.s; k = m.light + (1 - m.light) * m.glow * .95; if (focus > .01 && m !== lit) k *= 1 - .5 * focus;
      e = loose ? 1 - T.smooth((Math.abs(m.lx + cx - wide / 2) + w / 2 - wide / 2 + 14) / (w * .5)) : 1;
      y = k * m.fade * e * (1 - T.smooth(flat * 1.7)); y = y < .012 ? 0 : Math.round(y * 200) / 200;
      if (y !== m.op) { m.op = y; m.el.style.opacity = y; }
      if (y) m.el.style.transform = 'translate3d(' + (cx + m.lx - w / 2).toFixed(2) + 'px,' + (cy + m.ly - m.h * m.s / 2).toFixed(2) + 'px,0) scale(' + m.s.toFixed(4) + ')';
      y = k * (1 - T.smooth((gone - .45) / .55)); y = y < .012 ? 0 : Math.round(y * 200) / 200;
      if (y !== m.gop) { m.gop = y; m.glint.style.opacity = y; }
      if (y) { // the light lies along its path: seen from the end it is short, at speed it is drawn out
        r = Math.min(1.3, m.len); c = gone * gone * gone; e = (m.x < 0 ? -1 : 1) * c * wide * 1.1;
        m.glint.style.transform = 'translate3d(' + (cx + m.x + e).toFixed(2) + 'px,' + (cy + m.y).toFixed(2) + 'px,0) rotate(' + (Math.atan2(-m.nx, m.ny) * (1 - flat)).toFixed(4) + 'rad) scale(' + ((.4 + .6 * r) * m.s * (1 + tail * m.o.turn * r * 5 + m.glow * .9) + c * 46).toFixed(3) + ',' + (m.s * (1 + m.glow * .25) * (1 - .5 * c)).toFixed(3) + ')';
      }
    }
    e = T.smooth((out - 1.4) / 2.6) * (1 - T.smooth(flat * 2)); e = Math.round(e * 200) / 200; if (e !== lines.op) { lines.op = e; lines.style.opacity = e; }
    if (e) { y = (.86 + .14 * T.smooth(out / 4)).toFixed(4); if (y !== lines.was) { lines.was = y; lines.style.transform = 'translate3d(' + lines.x + 'px,' + lines.y + 'px,0) scale(' + y + ')'; } }
  }
  function hide() { if (hidden) return; hidden = true; for (var i = 0; i < 14; i++) { moons[i].op = moons[i].gop = 0; moons[i].el.style.opacity = moons[i].glint.style.opacity = 0; moons[i].glow = moons[i].hit = 0; } }
  function rest() { // stillness: of a few hundred moments of the clockwork, the one where most words can be read
    var i, k, sum, best = -1, at = 0; out = 99;
    for (k = 0; k < 260; k++) { clock = k * .173; show(0, 0, 0); for (sum = i = 0; i < 14; i++) sum += Math.min(.5, moons[i].op) + (moons[i].op < .1 ? -1 : 0); if (sum > best) { best = sum; at = clock; } }
    clock = at; for (i = 0; i < 14; i++) moons[i].glow = .35; lines.was = 0; show(0, 0, 0);
  }

  /* ---------- time ---------- */
  function ring(m, loud) { m.hit = 1; if (window.Sound && Sound.on) Sound.note(m.note, loud); if (window.Flight && Flight.pulse) Flight.pulse(.1); }
  function under(x, y) { // the word at this point of the sky, the nearest one if there are several
    for (var i = 0, m, b = null; i < 14; i++) { m = moons[i]; if (m.op > .12 && Math.abs(x - cx - m.lx) < m.w * m.s / 2 + 12 && Math.abs(y - cy - m.ly) < m.h * m.s / 2 + 12 && (!b || m.z > b.z)) b = m; }
    return b;
  }
  function frame(dt) {
    if (T.y > top + tall || T.y + T.H < top) return;
    var i, m, lap, flat = 0, gone = 0, rate;
    if (away >= 0) { away += dt; flat = T.smooth(away / GATHER); gone = T.clamp((away - JUMP) / .7); if (gone >= 1) { hide(); return; } }
    else if (out || T.y + T.H > top + tall * .45) out += dt; else return;
    hidden = false;
    lit = away < 0 && out > 3 ? held && T.touch && moved < 8 ? under(fx, fy) : T.pointer && !held ? under(T.px - left, T.py + T.y - top) : null : null;
    focus = T.damp(focus, lit ? 1 : 0, 3.5); slow = T.damp(slow, lit ? .03 : 1, 2.6);
    if (held) { v = T.damp(v, T.clamp(-pull / dt / (U * 1.55), -1.5, 1.5), 7); pull = 0; } else v = T.damp(v, 0, lit ? 4 : .5);
    rate = TAU / YEAR * slow + v + 1.15 * flat * flat * (1 - T.smooth((away - 1.06) / .16)); clock += rate * dt;
    for (i = 0; i < 14; i++) {
      m = moons[i]; lap = Math.floor((m.a + clock * m.o.turn - FRONT) / TAU);
      if (m.lap !== null && lap !== m.lap && away < 0 && out > 2) ring(m, Math.abs(v) > .25 ? .3 : .5);
      m.lap = lap; m.hit = T.damp(m.hit, 0, 1.5); m.glow = T.damp(m.glow, m === lit ? 1 : m.hit, m === lit || m.hit > m.glow ? 7 : 2.2);
    }
    show(flat, gone, Math.min(1.6, Math.abs(rate)));
  }

  /* ---------- the launch ---------- */
  function leave() { if (!T.reduce) { away = 0; held = false; } }
  function land() { clearTimeout(back); busy = false; send.removeAttribute('aria-disabled'); if (away >= 0) { away = -1; out = .01; v = 0; } }
  window.addEventListener('launch', leave); window.addEventListener('arrived', land);
  send.addEventListener('click', function () {
    if (busy) return; busy = true; send.setAttribute('aria-disabled', 'true');
    var ms = window.Flight && Flight.launch ? Flight.launch() : 0;          // Flight fires 'launch' and 'arrived' and calls the sound
    if (!(ms > 0)) { ms = T.reduce ? 1500 : 3400; if (away < 0) { leave(); if (window.Sound && Sound.on) Sound.launch(ms); } back = setTimeout(land, ms); }
    else back = setTimeout(land, ms + 2500);                                // never stuck, whatever happens
  });
  if (still) return;

  sky.insertBefore(lines, core); moons.forEach(function (m) { $('moons').insertBefore(m.glint, spans[0]); }); sky.classList.add('turning');
  T.measure(measure);
  if (T.reduce) return;
  T.add(frame, 60);
  /* the hand: sideways turns the works, up and down stays with the page */
  sky.addEventListener('pointerdown', function (e) { if (e.button) return; held = true; moved = pull = 0; hx = e.clientX; fx = e.clientX - left; fy = e.clientY + T.y - top; sky.setPointerCapture(e.pointerId); sky.classList.add('held'); });
  sky.addEventListener('pointermove', function (e) { if (held) { pull += e.clientX - hx; moved += Math.abs(e.clientX - hx); hx = e.clientX; } });
  function drop(e) { if (!held) return; held = false; sky.classList.remove('held'); if (e.type === 'pointerup' && moved < 6 && away < 0) { var m = under(e.clientX - left, e.clientY + T.y - top); if (m) ring(m, .6); } }
  sky.addEventListener('pointerup', drop); sky.addEventListener('pointercancel', drop);
})();
