/* Play: what the swarm and the pointer get up to when nobody needs an answer. They are a pair. The balls go wherever it goes, pick a
   game at random, get carried away, and drop everything the moment something happens to it. A game gives ball i of n a place in
   viewport px around C, the middle of the pointer's body; the balls fly there on springs of their own (swarm.js). duo.js can give them a
   place of their own (Play.away), a part to play in one of its shows (Play.cast), or send a few of them to the pointer (Play.few). */
window.Play = (function () {
  var A = window.Alive, T = window.Tick; if (!A || T.reduce) return null;
  var me = A.me, small = T.W < 761, S = small ? .74 : 1, R = small ? 3.6 : 4.7, TAU = 6.2832, C = { x: 0, y: 0 }, n = 0, B = [], trail = [], zip = 0, now = 0;
  var g = { name: 'flock', t: 0, end: 1 }, last = ['', ''], dizzy = 0, veil = null, sky = null, out = { x: 0, y: 0, t: 0 }, over = null, sign = '', told = 0, peek = document.getElementById('peek'), gap = { x: 0, y: 0 }, aim = null, pen = { x: 0, y: 0 }, away = null, few = 0, visits = 0, Play;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pos(v) { return Math.max(0, v); }
  function sing(f) { if (window.Sound && Sound.on) f(Sound); }
  function put(o, x, y, r, lift, k, m, c) { o[0] = x; o[1] = y; o[2] = R * r; o[3] = lift; o[4] = k; o[5] = m || 3; if (c) o[6] = c; }
  function go(name, len) { g = { name: name, t: T.t, end: T.t + (len || rnd(5, 8)), a: rnd(0, TAU), k: 3 + (Math.random() * 3 | 0), d: Math.random() < .5 ? -1 : 1 }; veil = null; A.fat(0);
    if (T.touch) g.y = [.54, .4, .66, .3, .76].filter(function (k) { var el = document.elementFromPoint(T.W - 62, T.H * k); return el && !el.closest('a,button,input,p,li,h2,h3,.seg,.pmeta'); })[0] || .54;      // on a phone they never sit down on something you want to press or read
  }
  function burst(v, x, y, fall) {                                            // everything flies out from x, y
    B.forEach(function (b, i) { var dx = b.x - x, dy = b.y - T.y - y, d = Math.hypot(dx, dy); if (d < 14) { dx = Math.cos(i * 2.4); dy = Math.sin(i * 2.4); d = 1; } d = v * rnd(.7, 1.3) / d; b.vx = dx * d; b.vy = dy * d; b.free = .13; b.fall = fall || 0; });
    sing(function (s) { s.small(g.name === 'hide' ? 'chirp' : 'pop', g.name === 'hide' ? 17 : 8 + (Math.random() * 6 | 0), .12); s.note(8 + (Math.random() * 5 | 0), .35); });
  }
  function along(s, way) {                                                   // the place s px back on the way the pointer came, or on another way
    way = way || trail; for (var i = 1, p = way[0] || [C.x, C.y], q, l; i < way.length; i++) { q = way[i]; l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; if (s <= l) return [p[0] + (q[0] - p[0]) * s / l, p[1] + (q[1] - p[1]) * s / l, (p[0] - q[0]) / l, (p[1] - q[1]) / l]; s -= l; p = q; }
    return [p[0], p[1], 1, 0];
  }
  function near(sel, most) {                                                 // the closest thing of that kind that can be seen
    var best = null; document.querySelectorAll(sel).forEach(function (el) { var b = el.getBoundingClientRect(), d; if (b.width < 40 || b.top < 84 || b.bottom > T.H - 8) return; d = Math.hypot(T.clamp(C.x, b.left, b.right) - C.x, T.clamp(C.y, b.top, b.bottom) - C.y); if (d < most) { most = d; best = el; } }); return best;
  }
  /* where capital letters have a top to sit on, as a part of their width; the ones left out have two horns */
  var TOPS = { A: [.5], L: [.2], J: [.72], O: [.5], C: [.55], G: [.55], Q: [.5], S: [.5], I: [.5], T: [.25, .75], E: [.25, .75], F: [.25, .75], P: [.3], R: [.3], B: [.35], D: [.35] };
  function roost(el) {
    var at = [], b = el.getBoundingClientRect(), x, r, cs, pen, m, cap, walk, node, i, c;
    if (!el.closest('.impact')) for (x = 18; x < b.width - 16; x += 12) at.push([x, 0]);
    else {
      cs = getComputedStyle(el); pen = document.createElement('canvas').getContext('2d'); pen.font = cs.fontWeight + ' 100px ' + cs.fontFamily; m = pen.measureText('H'); cap = (m.fontBoundingBoxAscent - m.actualBoundingBoxAscent) / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent) || .2;
      walk = document.createTreeWalker(el, 4); r = document.createRange();
      while ((node = walk.nextNode())) for (i = 0; i < node.length; i++) { c = node.data[i].toUpperCase(); if (!/[A-Z0-9]/.test(c)) continue; r.setStart(node, i); r.setEnd(node, i + 1); m = r.getBoundingClientRect(); (TOPS[c] || [.16, .84]).forEach(function (k) { at.push([m.left + m.width * k - b.left, m.top + m.height * cap - b.top]); }); }
    }
    if (at.length < 3) return null; at.sort(function (p, q) { return Math.abs(p[0] + b.left - C.x) - Math.abs(q[0] + b.left - C.x); }); return { el: el, at: at.slice(0, Math.max(3, n)), x: b.left, y: b.top };
  }

  var GAMES = {
    flock: function (i, o, t, b) {                                           // round and round, each its own way; now and then one dives in for a kiss
      var a = b.p + T.t * b.s * (1.1 + .5 * b.a), kiss = Math.pow(pos(Math.sin(T.t * (.7 + .2 * b.a) + b.p * 3)), 10), r = (46 + 40 * b.a + 14 * Math.sin(T.t * 1.7 + b.p * 5)) * S * (1 - .92 * kiss) * (window.Grown && Grown.pull > .4 ? 1.7 : 1);
      put(o, C.x + Math.cos(a) * r * 1.15, C.y + Math.sin(a) * r * .86 + Math.sin(T.t * 2.3 + b.p * 7) * 6, b.q, 12 + 8 * Math.sin(a), 46 + 30 * b.a, 3.4);
    },
    chase: function (i, o) { var p = along(20 + i * (3.5 + 8.5 * zip)), w = Math.sin(T.t * 11 - i * .62) * (3 + i * .12); put(o, p[0] - p[3] * w, p[1] + p[2] * w, 1.35 - .75 * i / n, 12, 330 - 150 * i / n, 3.6); },
    ride: function (i, o, t, b) { var d = T.vy > 0 ? 1 : -1; put(o, C.x + Math.sin(T.t * 7 - i * .5) * 5, C.y + d * (12 + i * 5.5), 1.2 - .6 * i / n, 10, 210); },
    moons: function (i, o) {
      var j = i % 3, a = (i / 3 | 0) * TAU / Math.ceil(n / 3) + T.t * (1.9 + .35 * j) * g.d, r = (54 + 10 * j) * S, th = j * 1.0472 + T.t * .22, X = Math.cos(a) * r, Y = Math.sin(a) * r * .32, z = Math.sin(a), x = X * Math.cos(th) - Y * Math.sin(th), y = X * Math.sin(th) + Y * Math.cos(th);
      put(o, C.x + x, C.y + y, (.95 + .4 * z) * (z < 0 ? T.clamp((Math.hypot(x, y) - 8) / 9) : 1), 14 + 10 * z, 130);
    },
    tag: function (i, o, t, b) {                                             // one is glowing and wants to be rid of it
      var it = B[g.it], x = b.x, y = b.y - T.y, p, dx, dy, d; if (!it) return GAMES.flock(i, o, t, b);
      if (b === it) { p = B[g.prey]; dx = (p ? p.x : C.x) - x; dy = (p ? p.y - T.y : C.y) - y; d = Math.hypot(dx, dy) || 1; put(o, x + dx / d * Math.min(d + 24, 100), y + dy / d * Math.min(d + 24, 100), 1.4, 16, 64); return; }
      GAMES.flock(i, o, t, b); dx = x - it.x; dy = y + T.y - it.y; d = Math.hypot(dx, dy) || 1; if (d > 92) return;
      o[0] = x + dx / d * 60 - dy / d * 34 * b.s; o[1] = y + dy / d * 60 + dx / d * 34 * b.s; o[4] = 50; d = Math.hypot(o[0] - C.x, o[1] - C.y); if (d > 150 * S) { o[0] = C.x + (o[0] - C.x) * 150 * S / d; o[1] = C.y + (o[1] - C.y) * 150 * S / d; }
    },
    juggle: function (i, o, t, b) {                                          // the pointer juggles, the others hop on both sides and watch
      var m = Math.min(n, 7), v, s, j; if (i < m) { v = (T.t * .58 + i / m) % 1 * 2; s = v % 1; put(o, C.x + (v < 1 ? -1 : 1) * (36 - 72 * s) * S, C.y - (10 + 384 * s * (1 - s)) * S, 1.2, 14, 420); if (!i) b.hot = 1; return; }
      j = i - m; s = j % 2 ? 1 : -1; j = j / 2 | 0; put(o, C.x + s * (66 + j * 11) * S, C.y + (20 - Math.abs(Math.sin(T.t * 6 + j * .6)) * 10) * S, .9, 8, 150);
    },
    leap: function (i, o, t) {                                               // one after another they jump over it
      var c = n * .13 + .9, v = pos(t - i * .13), k = Math.floor(v / c), s = T.smooth((v - k * c) / .72), a = i * TAU / n + T.t * .4 + k * 3.1416, h = Math.sin(s * 3.1416), r = 62 * S * (1 - 2 * s);
      put(o, C.x + Math.cos(a) * r, C.y + Math.sin(a) * r * .8 - h * 50 * S, 1 + .55 * h, 8 + 30 * h, 260);
    },
    five: function (i, o, t) {                                               // a queue of high fives
      var a = ((i / n * TAU - t * 1.25) % TAU + TAU) % TAU, k = Math.pow(T.clamp(1 - Math.min(a, TAU - a) / .34), 1.5), r = (76 - 56 * k) * S, c = Math.cos(g.a), s = Math.sin(g.a); a += g.a; put(o, C.x + Math.cos(a) * r, C.y + Math.sin(a) * r, 1 + .5 * k, 10 + 8 * k, 300);
      if (k > .8 && g.hit !== i) { g.hit = i; A.push(-c * 170, -s * 170); A.jolt(.5); sing(function (x) { x.small('pop', 9 + i % 5, .1); }); }
    },
    hide: function (i, o, t, b) { var v = veil, k = Math.pow(pos(Math.sin(T.t * 1.5 + b.p * 4)), 14), w = v.width / 2 - 8 + 18 * k, h = v.height / 2 - 8 + 18 * k, p = A.rim(v.left + v.width / 2, v.top + v.height / 2, w, h, 14, A.rim.round(w, h, 14) * (i + .5) / n); put(o, p[0], p[1], 1, 6, 150); },
    birds: function (i, o, t, b) { var s = sky.at[i % sky.at.length], hop = Math.pow(pos(Math.sin(T.t * .9 + b.p * 6)), 40) * 15; put(o, sky.x + s[0], sky.y + s[1] - R * (1 + 1.9 * (i / sky.at.length | 0)) - hop, 1.02, 3 + hop, 190, 2.2, 1.1); },
    flower: function (i, o) { var a = i * TAU / n, r = (50 + 27 * Math.cos(g.k * a + T.t * 2.4)) * S; a += T.t * .7 * g.d; put(o, C.x + Math.cos(a) * r, C.y + Math.sin(a) * r, 1.05, 12, 170); },
    snake: function (i, o, t) { var u = t - i * .034; put(o, C.x + Math.cos(u * 1.9 + g.a) * 94 * S, C.y + Math.sin(u * 2.7) * 62 * S, 1.55 - .95 * i / n, 13, 300, 3.8); },
    eat: function (i, o, t, b) {                                             // it gets hungry, thinks better of it, and spits him out
      var a = i * TAU / n + T.t * .5, r = (92 + 5 * Math.sin(T.t * 9 + i)) * S; if (i || t > 2.1) { put(o, C.x + Math.cos(a) * r, C.y + Math.sin(a) * r * .85, i ? .9 : 1.4, 10, i ? 110 : 60); return; }
      if (t < .75) put(o, me.tx + 5 + Math.cos(T.t * 9) * 34 * (1 - t / .75), me.ty + 4 - 44 * pos(1 - t / .7), 1.4, 14, 240); else put(o, me.x, me.y, 0, 9, 500);
    },
    face: function (i, o, t) {                                               // the pointer is the nose
      var e = n > 13 ? 3 : 1, k = Math.floor(t / 1.5) % 4, s = i < e ? -1 : 1, shut = Math.pow(pos(Math.sin(T.t * 2.1)), 30), a, m = 1.2 * S;
      if (i < e * 2) { a = i * 2.1; k = k === 2 && s > 0; put(o, C.x + m * (s * 25 + (k ? (i % e - (e - 1) / 2) * 6 : Math.cos(a) * 2.4 * (e > 1))), C.y + m * (-29 + (k ? 0 : Math.sin(a) * 2.4 * (e > 1))), (k ? .8 : 1.25) * (1 - .6 * shut), 12, 220, 4); return; }
      a = (i - e * 2 + .5) / (n - e * 2); if (k === 1) put(o, C.x + Math.cos(a * TAU) * 11 * m, C.y + (34 + Math.sin(a * TAU) * 13) * m, .9, 12, 220); else { a = .42 + a * 2.3; put(o, C.x + Math.cos(a) * 44 * m, C.y + (6 + Math.sin(a) * 34 + (k === 3 ? Math.sin(T.t * 14) * 2.5 : 0)) * m, .95, 12, 220); }
    },
    tower: function (i, o, t, b) {                                           // the human pyramid, which never ends well
      var w = Math.ceil((Math.sqrt(8 * n + 1) - 1) / 2), r = 0, j = i; while (j >= w - r) { j -= w - r; r++; } if (t < i * .06) return GAMES.flock(i, o, t, b);
      put(o, C.x + ((j - (w - r - 1) / 2) * 12 + Math.sin(T.t * 2.3 + r * .2) * r * 2 * T.clamp(t / 2.5)) * S, C.y - (27 + r * 10.4) * S, 1.04, 9, 260, 1.7);
    },
    twin: function (i, o) { var c = A.body()[i % 6], k = ((i / 6 | 0) + .5) / Math.ceil(n / 6), s = 1.75 * S; put(o, me.tx + g.d * 74 * S + (c[0].x + (c[2].x - c[0].x) * k) * s, me.ty - 12 + (c[1].x + (c[3].x - c[1].x) * k) * s, (c[4].x + (c[5].x - c[4].x) * k) * s * .8 / R, 12, 150, 3.6); },
    /* and what happens to it, happens to them */
    bloom: function (i, o, t) { var a = i * TAU / n, k = Math.sin(3.1416 * T.clamp(t / 1.6)), r = (18 + 92 * k * (.45 + .55 * Math.abs(Math.cos(2.5 * a)))) * S; a += t * 1.4; put(o, C.x + Math.cos(a) * r, C.y + Math.sin(a) * r, 1 + .5 * k, 12 + 12 * k, 260); },
    gather: function (i, o, t) { var a = i * 2.4 + T.t * 9, r = 80 * pos(1 - t * 2.4 + i / n * .5); put(o, C.x + Math.cos(a) * r, C.y + Math.sin(a) * r, T.clamp((r - 2) / 14), 12, 420); },
    dizzy: function (i, o) { var a = T.t * 7 + i * TAU / n; put(o, C.x + Math.cos(a) * 36 * S, C.y + (-30 + Math.sin(a) * 10) * S, .62 + .2 * Math.sin(a), 14, 360, 2.4); },
    nap: function (i, o, t, b) { var w = 9, r = 0, j = i; while (j >= w - r) { j -= w - r; r++; } if (i < 2 && t < 1.3) { put(o, C.x + (i ? 1 : -1) * (12 + 24 * Math.abs(Math.sin(t * 9))), C.y - 4, 1.1, 8, 300); return; } put(o, me.tx + (34 + j * 11.6 + r * 5.8 + Math.sin(b.p * 9) * 1.6) * S, me.ty + (9 - r * 9.6) * S, .86 + .3 * b.a + .09 * Math.sin(T.t * 1.5 - i * .15), 3, 90, 1.7); },
    race: function (i, o) { var h = me.hug || g.h, p; g.h = h; if (!h) return GAMES.flock(i, o, 0, B[i]); p = 9 - 5 * me.press; p = A.rim(h.x, h.y, h.w + p, h.h + p, h.r + p, T.t * 130 * g.d + i * A.rim.round(h.w + p, h.h + p, h.r + p) / n); put(o, p[0], p[1], .82 + .34 * Math.sin(T.t * 8 - i * .9), 8, 260, 2.6); },
    frame: function (i, o) { var b = g.b, w = b.width / 2 + 9, h = b.height / 2 + 9, p = A.rim(b.left + b.width / 2, b.top + b.height / 2, w, h, 24, T.t * 170 + i * A.rim.round(w, h, 24) / n); put(o, p[0], p[1], 1.05 + .3 * Math.sin(T.t * 6 - i * .7), 9, 210); },
    sign: function (i, o, t) { var p = Play.draw(sign, i, n, t), s = 30 * S; put(o, (C.x > T.W - 130 ? C.x - 76 : C.x + 76) + p[0] * s, Math.max(110, C.y - 56) + p[1] * s, (n > 13 ? .95 : 1.15) * p[2], 12, 210, 2.6); },
    edge: function (i, o, t) {                                               // it left the window: they wait where it went, looking out
      var side = Math.min(out.x, T.W - out.x) < Math.min(out.y, T.H - out.y), k = (i - n / 2) * 9, bob = 5 + 5 * Math.abs(Math.sin(T.t * 3.2 + i * .8)); if (side) put(o, out.x < T.W / 2 ? bob : T.W - bob, T.clamp(out.y + k, 80, T.H - 10), 1, 6, 80); else put(o, T.clamp(out.x + k, 10, T.W - 10), out.y < T.H / 2 ? 70 + bob : T.H - bob, 1, 6, 80);
    },
    launch: function (i, o, t) { var a = i * 2.4; if (t < 1.35) put(o, C.x + Math.cos(a) * (26 + rnd(-3, 3) * t * 2), C.y + Math.sin(a) * (22 + rnd(-3, 3) * t * 2), 1.1, 10, 300); else put(o, C.x + (i - n / 2) * 3, t < 2.3 ? -260 - i * 14 : C.y - 30, 1.2, 16, t < 2.3 ? 60 : 26); }
  };
  /* a few keep the pointer company while the rest are away: they circle it, wear it a crown, jump over it, or run round what it points at */
  function visit(i, o, b) {
    var h = me.hug, x = T.px + 4, y = T.py + 7, a = i * TAU / few, p, k, r;
    if (h) { p = 9 - 5 * me.press; p = A.rim(h.x, h.y, h.w + p, h.h + p, h.r + p, T.t * 150 + i * A.rim.round(h.w + p, h.h + p, h.r + p) / few); put(o, p[0], p[1], 1 + .3 * Math.sin(T.t * 8 - i * .9), 8, 260, 2.6); return; }
    if (visits % 3 === 1) { a += T.t * 2.6; put(o, x + Math.cos(a) * 25 * S, y - 27 * S + Math.sin(a) * 8 * S, .8 + .28 * Math.sin(a), 13 + 5 * Math.sin(a), 280, 2.4); return; }
    if (visits % 3 === 2) { k = (T.t * .75 + i / few) % 1; r = Math.sin(k * 3.1416); put(o, x + Math.cos(k * 3.1416) * 40 * S * (i % 2 ? 1 : -1), y + (16 - 58 * r) * S, .9 + .4 * r, 8 + 20 * r, 300); return; }
    a = b.p + T.t * b.s * 2; r = (24 + 22 * b.a + 8 * Math.sin(T.t * 2 + b.p * 5)) * S; put(o, x + Math.cos(a) * r, y + Math.sin(a) * r * .85, b.q, 12 + 8 * Math.sin(a), 90, 3.2);
  }
  var NEED = { juggle: 1, leap: 1, five: 1, eat: 1, twin: 1 };                // no fun without the pointer
  var ONLY = { chase: 1, ride: 1, gather: 1, dizzy: 1, nap: 1, race: 1, frame: 1, sign: 1, edge: 1 }, PICK = { tag: 4, moons: 3, birds: 3, juggle: 3, leap: 3, five: 3, hide: 3, snake: 3, eat: 3, face: 3, tower: 3, flower: 2, twin: 2 };

  function signOf(el) {                                                      // a small picture of whatever it points at
    var a, s; if (!el || !el.closest) return '';
    if (el.closest('.price,.pmeta')) return 'rupee';
    if (el.closest('a[href^=mailto],a[href^=tel],#copy')) return 'heart';
    if ((a = el.closest('[role=tab],.pit span'))) { s = a.textContent.toLowerCase(); return /whats|assist|ai |chat|bundle/.test(s) ? 'chat' : /pay|price/.test(s) ? 'rupee' : /find|seo|search/.test(s) ? 'lens' : /growth|sheet|lead/.test(s) ? 'chart' : /prem|anim/.test(s) ? 'gem' : /essen|site|domain|page/.test(s) ? 'house' : 'tick'; }
    return '';
  }
  function choose() {
    var reading = !me.out && me.text && me.rest > 1, list = [], name, el, k, i; for (k in PICK) if (last.indexOf(k) < 0 && !(away && NEED[k])) for (i = PICK[k]; i--;) list.push(k);
    name = reading || (T.touch && !me.out && last[0] !== 'birds') ? 'birds' : list[Math.random() * list.length | 0];                          // while you read, or hold a phone still, they sit down somewhere
    if (name === 'birds') { el = near('.impact .ln>span,h3.impact,.btn,.slip,.dock', reading || T.touch ? 900 : 420); sky = el && roost(el); if (!sky) name = 'moons'; }
    if (name === 'hide') { el = near('.btn,.chip,.slip,.msg,.dock,.seg', 400); if (!el) name = 'tag'; }
    last = [name, last[0]]; go(name, reading ? 12 : T.touch && name === 'birds' ? rnd(9, 14) : 0); if (name === 'hide') { g.el = el; veil = el.getBoundingClientRect(); g.end = T.t + rnd(3, 4.5); } if (name === 'eat') g.end = T.t + 3.4;
  }

  function step(dt, list) {
    var t = T.t - g.t, sp = me.speed, want = '', b, d, p, i, own, scouts = list.length < 12, k;
    few = scouts || T.touch ? 0 : Math.min(Play.few, list.length - 8); if (few && !Play.had) visits++; Play.had = few; n = list.length - few; B = few ? list.slice(0, n) : list;
    pen.x = T.px; pen.y = T.py; away = scouts ? (me.out && !T.touch ? pen : null) : Play.away; own = away || me; if (own !== aim) { gap.x = aim ? C.x - own.x : 0; gap.y = aim ? C.y - own.y : 0; aim = own; if (away && NEED[g.name]) go('flock', .8); }      // from one place to another they glide
    k = Math.exp(-4.5 * dt); gap.x *= k; gap.y *= k; C.x = own.x + gap.x; C.y = own.y + gap.y;
    if (!trail[0] || Math.hypot(me.tx + 5 - trail[0][0], me.ty + 9 - trail[0][1]) > 2) { trail.unshift([me.tx + 5, me.ty + 9]); if (trail.length > 90) trail.pop(); }
    zip = T.damp(zip, T.clamp(sp / 900), sp > zip * 900 ? 14 : 5); Play.show = !scouts && Play.cast; if (Play.show) { veil = null; A.fat(0); if (g.name !== 'flock') go('flock', 1); g.t = T.t; g.end = T.t + 1; return; }
    if (me.over !== over) { over = me.over; sign = signOf(over); told = T.t; }
    if (g.name === 'launch' || g.name === 'bloom') { if (T.t < g.end) return; }
    if (away) want = ''; else if (me.out) want = sp > 620 || (g.name === 'chase' && zip > .14) ? 'chase' : ''; else if (!me.here) want = 'edge'; else if (me.held) want = 'gather'; else if (dizzy > T.t) want = 'dizzy'; else if (me.asleep) want = 'nap';
    else if (peek && peek.classList.contains('on')) want = 'frame'; else if (sign && T.t - told > .2 && T.t - told < 3.4 && !T.touch) want = 'sign'; else if (me.hug) want = 'race';
    else if (T.touch && Math.abs(T.vy) > 140) want = 'ride'; else if (sp > 620 || (g.name === 'chase' && zip > .14)) want = 'chase';
    if (want) { if (g.name !== want) go(want, 1e6); }
    else if (ONLY[g.name]) {                                                 // it stopped: they run into its back
      if (g.name === 'chase' && !away) { d = Math.hypot(me.vx, me.vy) || 1; B.forEach(function (b, i) { b.vx += me.vx / d * rnd(120, 420); b.vy += me.vy / d * rnd(120, 420); }); A.jolt(.9); A.push(me.vx / d * 380, me.vy / d * 380); sing(function (s) { s.note(6, .35); }); }
      go('flock', T.touch ? .5 : rnd(.8, 1.8));
    } else if (T.t > g.end) { if (g.name === 'hide') burst(760, veil.left + veil.width / 2, veil.top + veil.height / 2); if (g.name === 'flock') choose(); else go('flock', rnd(.8, T.touch ? 1.2 : 2)); }
    t = T.t - g.t;
    /* what the games themselves need, frame by frame */
    if (g.name === 'tag') {
      if (!B[g.it]) { g.it = Math.random() * n | 0; g.prey = (g.it + 1) % n; g.next = 0; } b = B[g.it]; b.hot = 1; p = B[g.prey]; d = Math.hypot((p ? p.x : C.x) - b.x, (p ? p.y : C.y + T.y) - b.y);
      if (d < (p ? 13 : 19) && T.t > g.next) { g.next = T.t + .35; i = g.it; if (p) g.it = g.prey; else { A.heat(.9); A.jolt(1); A.push((C.x - b.x) * 16, (C.y + T.y - b.y) * 16); g.it = (i + 3) % n; } g.prey = !away && Math.random() < .22 ? -1 : (g.it + 1 + (Math.random() * (n - 2) | 0)) % n; if (g.prey === i) g.prey = -1; sing(function (s) { s.small('chirp', 15 + i % 4, .07); }); }
    } else if (g.name === 'juggle') { A.wear('flat', .15); if (Math.sin(T.t * 14.6) > .9) A.push(0, 46); }
    else if (g.name === 'five') A.reach(Math.cos(g.a), Math.sin(g.a), 16 + 3 * Math.sin(T.t * 8));
    else if (g.name === 'hide') { veil = g.el.getBoundingClientRect(); p = away ? pen : C; if (t > .8 && p.x > veil.left - 26 && p.x < veil.right + 26 && p.y > veil.top - 26 && p.y < veil.bottom + 26) g.end = 0; }      // found you
    else if (g.name === 'birds') {
      p = away ? pen : C; b = sky.el.getBoundingClientRect(); sky.x = b.left; sky.y = b.top; d = Math.hypot(T.clamp(p.x, b.left + sky.at[0][0] - 70, b.left + sky.at[0][0] + 70) - p.x, b.top + sky.at[0][1] - 8 - p.y); if (b.top < 60 || b.top > T.H) g.end = 0;
      if (t > 1.2 && d < 34 && !T.touch && (away ? me.fast : sp) > 40) { burst(620, p.x, p.y); go('flock', 1.2); }                                                           // shoo
    } else if (g.name === 'eat') {
      if (t > .4 && t < .76) A.wear('open', .08); else if (t >= .76 && t < .95) A.wear('shut', .08); if (t > .9 && !g.ate) { g.ate = 1; A.fat(15); A.jolt(1.3); sing(function (s) { s.small('boing', 3, .15); }); }
      if (t > 2.1 && !g.spat) { g.spat = 1; A.fat(0); A.wear('open', .22); A.jolt(1.5); A.push(0, 420); b = B[0]; b.x = C.x; b.y = C.y - 14 + T.y; b.vx = rnd(-300, 300); b.vy = -1050; b.fall = 1500; b.free = .42; sing(function (s) { s.small('pop', 14, .16); }); } if (t > 2.1) B[0].hot = pos(1 - (t - 2.1) / 1.2);
    } else if (g.name === 'tower') { if (!away) A.wear('flat', .15); if (T.t > g.end - .9 && !g.fell) { g.fell = 1; B.forEach(function (b) { b.free = .75; b.fall = 1700; b.vx = rnd(-280, 280); b.vy = rnd(-320, -60); }); if (!away) A.jolt(1.4); sing(function (s) { s.small('boing', 5, .13); }); } }
    else if (g.name === 'gather') { A.fat(21 * T.clamp(t * 1.9) + 5 * T.clamp((t - 1) / 2)); A.jolt(.15 + T.clamp(t / 3)); if (t > 1.2) A.heat(T.clamp((t - 1.2) / 2)); if (t > 3.4) { A.fat(0); B.forEach(function (b) { b.x = C.x; b.y = C.y + T.y; }); burst(1500, C.x, C.y); g.t = T.t; } }      // it can't hold them for ever
    else if (g.name === 'dizzy') A.push(Math.sin(T.t * 9) * 34, 0); else if (g.name === 'nap' && t < 1.3 && Math.sin(t * 9) < .05) A.jolt(.5);
    else if (g.name === 'frame') g.b = peek.getBoundingClientRect();
    if (T.touch) A.seat = g.name === 'birds' ? { x: T.clamp(sky.x + sky.at[0][0] + 26, 30, T.W - 30), y: sky.y + sky.at[0][1] - 16 } : { x: T.W - (g.name === 'ride' || g.name === 'flock' ? 20 : 62), y: T.H * (g.y || .54) };
  }

  A.hear(function (what, x, y) {
    if (what === 'born') Play.born = true; if (!n) return;
    if (what === 'tap') { burst(640, x, y); if (!ONLY[g.name]) go('flock', 1.1); }
    else if (what === 'double') go('bloom', 1.6);
    else if (what === 'let go') { B.forEach(function (b) { b.x = C.x; b.y = C.y + T.y; }); burst(1350, C.x, C.y); go('flock', 1.5); }
    else if (what === 'shake') { burst(900, C.x, C.y); dizzy = T.t + 3; sing(function (s) { s.small('boing', 6, .14); }); }
    else if (what === 'wake') { burst(700, C.x, C.y); go('flock', 1); }
    else if (what === 'leave') out = { x: x, y: y, t: T.t };
    else if (what === 'back') go('bloom', 1.6);
    else if (what === 'key') B.forEach(function (b, i) { b.vy -= 60 + i * 13 % 90; });
  });
  document.addEventListener('click', function (e) { if (n && e.target.closest && e.target.closest('#send')) go('launch', 3.6); });

  return Play = {
    born: false, draw: null, away: null, cast: null, few: 0, had: 0, show: null, put: put, along: along, burst: burst, tops: function (el) { var r = roost(el); return r && r.at; }, tail: function (i, o) { GAMES.chase(i, o); }, get name() { return g.name; }, go: go, step: step, roost: function (sel) { sky = roost(document.querySelector(sel)); go('birds', 9); },
    place: function (i, o, b) { if (i >= n) visit(i - n, o, b); else if (Play.show) Play.show(i, o, b, n); else (GAMES[g.name] || GAMES.flock)(i, o, T.t - g.t, b); },
    cover: function (x, y) { return veil ? T.clamp((Math.max(veil.left - x, x - veil.right, veil.top - y, y - veil.bottom) + 5) / 8) : 1; }       // who hides is out of sight
  };
})();
