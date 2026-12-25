/* Duo: two minds. The creature (alive.js) and the swarm (swarm.js, play.js) have lives of their own on this page. First they show a
   visitor round: one stop in every part of it, where they do for real what they talk about. After that it is free time, and they swing,
   race, fly and fight dragons all over the window, together or each on its own. They keep coming back to the pointer, and whenever it
   rests for a moment a few of them come and keep it company. A press, typing or a quick scroll ends whatever they are up to.
   An act is run once a frame and gives back whether it goes on; it leads the creature with A.roam and the balls with P.cast. */
(function () {
  var A = window.Alive, T = window.Tick, P = window.Play, root = document.documentElement; if (!A || !P || !window.Swarm || T.reduce) return;
  var $ = function (id) { return document.getElementById(id); }, me = A.me, put = P.put, touch = T.touch, small = T.W < 761, S = small ? .74 : 1, TAU = 6.2832, REST = 2.3;
  var act = null, wait = 0, quiet = 0, calm = 0, rush = 0, born = 0, spot = null, whole = -9, seen = {}, tries = {}, jump = null, last = [], hugged = 0, touched = 0, keys = false;
  var BUSY = 'a,button,input,p,li,.eyebrow,h1,h2,h3,dl,label,table,.msg,.seg,.pmeta,.oval,.tell,#pit *', PERCH = '.btn,.chip,.dock,.sound,.slip,.seg,.sw,.nav a,.impact .ln>span,h3.impact,.oval,.msg.bot,#bizForm';
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function sing(f) { if (window.Sound && Sound.on) f(Sound); }
  function voice(kind, i, v) { sing(function (s) { s.small(kind, i, v || .12); }); }
  function box(el) { return el.getBoundingClientRect(); }
  function around(x, y, w, h) { return { left: x - w, right: x + w, top: y - h, bottom: y + h, width: 2 * w, height: 2 * h }; }
  function words(el) { var r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); }                                      // where the text itself is, not its column
  function floor() { return T.H - (touch ? 92 : 18); }
  function fits(b, low) { return b.width > 0 && b.top > 84 && b.bottom < T.H - (touch && !low ? 84 : 8); }                                             // low: it stands where a phone's bottom bar would be, and the bar is away
  function side(a, b) { var x = rnd(a, b) * T.W; return (T.pointer ? T.px > T.W / 2 : Math.random() < .5) ? x : T.W - x; }             // a good way from the pointer
  function open(x, y) { var el = document.elementFromPoint(x, y); return el && !el.closest(BUSY); }

  /* a free place in the window: nothing to read or press within r px, and not where the pointer is */
  function room(r) {
    var best = { x: T.W / 2, y: T.H / 2 }, top = -1e9, i, j, x, y, v, d;
    for (i = 0; i < 15; i++) {
      x = rnd(r + 12, T.W - r - 12); y = rnd(90 + r * .7, floor() - r * .7); d = T.pointer ? Math.hypot(x - T.px, y - T.py) : 400; v = Math.min(d, 420) * .5 - (d < 210 ? 300 : 0) + rnd(0, 40);
      for (j = 0; j < 5; j++) if (open(x + (j % 2 ? 0 : j - 2) * r * .4, y + (j % 2 ? j - 2 : 0) * r * .7)) v += 90;
      if (v > top) { top = v; best = { x: x, y: y }; }
    }
    return spot = best;
  }

  /* the ground for a show that needs h px of air above it: the bottom of the window, or higher up, on top of what there is to read and to press */
  function ground(h) {
    var low = floor(), best = low, top = -1, y, v, i; for (y = low; y > Math.max(T.H * .42, 100 + h); y -= 26) { for (v = -(low - y) / T.H * 3, i = 0; i < 24; i++) if (open(T.W * (.06 + .176 * (i % 6)), y - 7 - h * .24 * (i / 6 | 0))) v += .6; if (v > top + .4) { top = v; best = y; } }
    return best;
  }

  /* ---------- how it gets about ---------- */
  /* one jump to q, in an arc; true once it has landed, and then it sits there. A new key is a new jump */
  function hop(key, q, high, secs) {
    if (!jump || jump.key !== key) { jump = { key: key, x: me.tx, y: me.ty, t: T.t, d: secs || T.clamp(Math.hypot(q.x - me.tx, q.y - me.ty) / 950, .42, .9), h: high === undefined ? 70 : high }; A.jolt(.7); }
    var k = T.clamp((T.t - jump.t) / jump.d); if (k < 1) { A.roam(T.mix(jump.x, q.x, k), T.mix(jump.y, q.y, k) - 4 * jump.h * k * (1 - k), 0); return false; }
    if (!jump.down) { jump.down = true; A.jolt(1); A.push(0, 300); sing(function (s) { s.tick(); }); }
    A.roam(q.x, q.y, 300); return true;
  }
  function ride(key, x, y, high, secs) { if (hop(key, { x: x, y: y }, high, secs)) { A.roam(x, y, 0); return true; } }                       // the same, onto something that moves
  function sit(b, k) { return { x: b.left + b.width * (k === undefined ? .5 : k), y: b.top < 100 ? b.bottom + 17 : b.top - 14 }; }
  function tap(el) { if (el.animate) el.animate([{ translate: '0 0' }, { translate: '0 5px' }, { translate: '0 -2px' }, { translate: '0 0' }], { duration: 420, easing: 'ease-out' }); }      // what it lands on gives a little
  function draw(name, x, y, s, t) { P.cast = function (i, o, b, n) { var p = P.draw(name, i, n, t); put(o, x + p[0] * s, y + p[1] * s, (n > 13 ? 1.1 : 1.2) * p[2], 12, 200, 2.8); }; }
  function run(b, gap, v) { P.cast = function (i, o, q, n) { var w = b.width / 2 + gap, h = b.height / 2 + gap, all = A.rim.round(w, h, 34), p = A.rim(b.left + b.width / 2, b.top + b.height / 2, w, h, 34, T.t * (v || 170) + i * all / n); put(o, p[0], p[1], 1.05 + .3 * Math.sin(T.t * 6 - i * .7), 9, 230); }; }
  /* the end of a show: the balls let go, and it jumps, high, back to the pointer */
  function leave(a, high, x, y) {
    if (!a.off) { a.off = 1; P.cast = P.away = null; A.size(1.4); P.burst(480, x === undefined ? me.x : x, y === undefined ? me.y : y, 700); a.home = touch && A.seat ? A.seat : T.pointer ? { x: T.px, y: T.py } : room(60); }
    if (T.pointer) { a.home.x = T.px; a.home.y = T.py; } if (T.t - jump.t < .5) A.wear('star', .1); return !hop('off', a.home, high, .85);
  }

  /* ---------- what it says: a bubble beside b, where it hides the least, for as long as it is called ---------- */
  var bubble = document.createElement('div'), told = { text: '', x: 0, y: 0, t: -1 }; bubble.className = 'tell'; bubble.setAttribute('aria-hidden', 'true'); document.body.append(bubble);
  function say(text, b, first) {                                            // first: the place to try before the others
    told.t = T.t;
    if (told.text !== text) {
      told.text = text; bubble.classList.remove('on'); bubble.textContent = text;
      var w = bubble.offsetWidth, h = bubble.offsetHeight, mx = (b.left + b.right) / 2, my = (b.top + b.bottom) / 2, best = -1e9;
      [[mx - w / 2, b.top - h - 44], [mx - w / 2, b.bottom + 20], [b.right + 26, my - h / 2], [b.left - w - 26, my - h / 2], [b.right - 24, b.bottom + 16], [b.left - w + 24, b.bottom + 16], [b.right - 24, b.top - h - 40], [b.left - w + 24, b.top - h - 40], [mx - w / 2, b.top - h - 120], [mx - w / 2, b.bottom + 90]].forEach(function (p, i) {
        var x = T.clamp(p[0], 12, T.W - w - 12), y = T.clamp(p[1], 84, T.H - h - (touch ? 90 : 14)), v = (i === first ? 40 : -3 * i) - Math.abs(x - p[0]) * .1 - Math.abs(y - p[1]) * .4, j;
        for (j = 0; j < 9; j++) if (open(x + w * (.06 + .44 * (j % 3)), y + h * (.1 + .4 * (j / 3 | 0)))) v += 12;
        if (x < b.right + 8 && x + w > b.left - 8 && y < b.bottom + 8 && y + h > b.top - 34) v -= 200;
        if (spot && x < spot.x + 74 * S && x + w > spot.x - 74 * S && y < spot.y + 74 * S && y + h > spot.y - 74 * S) v -= 90;               // nor what the balls are drawing
        if (v > best) { best = v; told.x = x - b.left; told.y = y - b.top; }
      });
      void bubble.offsetWidth; bubble.classList.add('on'); voice('chirp', 12 + text.length % 6, .1); setTimeout(function () { voice('chirp', 16, .08); }, 130);
    }
    bubble.style.translate = Math.round(b.left + told.x) + 'px ' + Math.round(b.top + told.y) + 'px';
  }

  /* ---------- the tour. el: what a stop is about; it begins when that can be seen and the page is still ---------- */
  var TOUR = [
    { name: 'hello', el: function () { return $('oval'); }, ready: function () { return T.t - born > 1; }, run: function (t, dt, a, b) {
      var p = a.p || (a.p = room(small ? 56 : 84)), s = small ? 36 : 46, q, u = t - 4.6;
      if (u < 0) { whole = T.t; draw('hi', p.x, p.y, s, t); hop('hi', { x: p.x + (p.x > T.W / 2 ? -2 : 2) * s, y: p.y }, 90); if (t > .5) say('Hi! We live in here. Let us show you around.', around(p.x, p.y, s * 1.2, s)); return true; }
      q = A.rim(b.left + b.width / 2, b.top + b.height / 2, b.width / 2 + 13, b.height / 2 + 13, 999, 340 * S * u); ride('pill', q[0], q[1], 100, .6); draw('down', T.W / 2, floor() - 64 * S, 40 * S, u);
      say('This pill is a window. Scroll, and you fly through it.', b); return u < 5.2;
    } },
    { name: 'sound', loose: true, el: function () { return $('sound'); }, ready: function () { return seen.hello && T.y < T.H * .4 && !(window.Sound && Sound.on); }, run: function (t, dt, a, b) {
      var k = Math.floor(t / .95), q = sit(b, .3 + .4 * (k % 2)); if (hop('sound' + k, q, 34, .5) && a.k !== k) { a.k = k; tap($('sound')); } run(b, 10, 120); say('Press this, and the whole page makes music.', b); return t < 4.2;
    } },
    { name: 'reel', low: true, el: function () { return root.classList.contains('in-reel') && $('dock'); }, run: function (t, dt, a, b) {
      var k = Math.floor(t / 1.1); if (hop('dock' + k, sit(b, [.7, .3, .55][k % 3]), 60, .55) && a.k !== k) { a.k = k; tap($('dock')); } run(b, 12, 190); say('A real site. ' + (touch ? 'Tap' : 'Click') + ' its name to open it.', b); return t < 4.6;
    } },
    { name: 'ask', el: function () { return $('chips'); }, ready: function () { return !$('log').querySelector('.you'); }, run: function (t, dt, a, b) {
      var chip = $('chips').querySelector('button'), c = box(chip), l = box($('log')), s = document.querySelector('.slip'), u = t - 9.4;
      if (t < 2.1) { hop('chip', sit(c), 80); say('Watch this. We ask, the swarm answers.', c); return true; }
      if (!a.asked) { a.asked = 1; tap(chip); chip.click(); }
      if (u < 0) { hop('log', { x: l.left + l.width * (small ? .5 : .62), y: Math.max(l.top, 110) }, 120); return true; }                // it steps back and watches
      l = box(s); if (l.top < 84 || l.top > T.H * .7) return false; hop('card', sit(l, .74), 110); say('And the owner gets this card.', around(l.left + l.width * .74, l.top, 60, 20)); return u < 3.4;
    } },
    { name: 'plans', el: function () { return $('planTabs'); }, run: function (t, dt, a, b) {
      var tabs = [].slice.call($('planTabs').querySelectorAll('button')), k = Math.floor(t / 1.35), n, p = box($('cPrice')), u = t - 1.35 * (tabs.length + .2);
      if (a.home === undefined) a.home = tabs.findIndex(function (x) { return x.getAttribute('aria-selected') === 'true'; });
      if (k < tabs.length) { n = (a.home + 1 + k) % tabs.length; if (hop('tab' + k, sit(box(tabs[n])), 52, .55) && a.k !== k) { a.k = k; tap(tabs[n]); tabs[n].click(); voice('pop', 9 + k * 2); } run(b, 12, 210); say('Slide to the size you need.', b); return true; }
      if (!fits(p)) return u < .3; hop('price', sit(p, .94), 90); if (u > .3) { run(p, 13, 150); say('One price, paid once.', p); } return u < 3.6;
    } },
    { name: 'compare', el: function () { return $('sw'); }, run: function (t, dt, a, b) {
      var k = Math.floor(t / 1.05); if (hop('sw' + k, sit(b, k % 2 ? .75 : .25), 40, .5) && a.k !== k) { a.k = k; tap($('sw')); } run(b, 12, 170); say('Want every plan side by side? Flick this switch.', b); return t < 4.4;
    } },
    { name: 'magic', el: function () { return $('bizForm'); }, run: function (t, dt, a, b) { var k = Math.floor(t / 1.6); hop('biz' + k, sit(b, .2 + .6 * (k % 2)), 60); run(b, 12, 260); say('Type your name here. We turn it into liquid metal.', b, 1); return t < 4.8; } },
    { name: 'send', el: function () { return $('send'); }, run: function (t, dt, a, b) {
      var k = Math.floor(t / 1.1), p = a.p || (a.p = room(small ? 54 : 84)); if (hop('send' + k, sit(b, k % 2 ? .66 : .34), 64, .55) && a.k !== k) { a.k = k; tap($('send')); voice('pop', 6 + k * 3); }
      if (k < 3) { whole = T.t; draw(['three', 'two', 'one'][k], p.x, p.y, small ? 38 : 58, t % 1.1); } else run(b, 14, 420); say(k < 3 ? 'Ready?' : 'Go on, press it.', b); return t < 5.6;
    } },
    { name: 'work', el: function () { return document.querySelector('#workList a'); }, run: function (t, dt, a, b) {
      var rows = [].filter.call(document.querySelectorAll('#workList a'), function (x) { return fits(box(x)); }), k = Math.floor(t / .85), el = rows[Math.min(k, rows.length - 1)], c, p = a.p || (a.p = room(small ? 50 : 76)); if (!el) return false;
      c = words(el.querySelector('.t')); hop('row' + Math.min(k, rows.length - 1), { x: c.right + 20, y: c.top + c.height * .5 }, 34, .5); draw('eye', p.x, p.y, small ? 36 : 52, t); say('All of these are live. Pick one and look inside.', around(c.right + 20, c.top + c.height * .5, 24, 24)); return t < Math.max(4.6, rows.length * .85 + 1);
    } },
    { name: 'contact', el: function () { return $('copy'); }, run: function (t, dt, a, b) { var p = a.p || (a.p = room(small ? 54 : 84)), c = box(document.querySelector('#contact a[href^=tel]')), k = Math.floor(t / 1.5); hop('call' + k, sit(k % 2 && fits(c) ? c : b), 60); draw('heart', p.x, p.y, small ? 40 : 60, t); say(seen.plans || seen.ask ? "That's the tour. Sameer is right here." : 'Sameer is right here.', b); return t < 5.4; } }
  ];
  function due() {
    for (var i = 0, s, el; i < TOUR.length; i++) { s = TOUR[i]; if (seen[s.name] || (tries[s.name] || 0) > 1) continue; el = s.el(); if (!el || (s.ready && !s.ready())) continue; if (s.loose ? box(el).width > 0 : fits(box(el), s.low)) return s; }
  }

  /* ---------- free time ---------- */
  function perch(from) {                                                     // somewhere to sit: a button, a card, the top of a letter
    var all = [].slice.call(document.querySelectorAll(PERCH)), i, el, b, at, x, y; for (i = 0; i < 14 && all.length; i++) {
      el = all.splice(Math.random() * all.length | 0, 1)[0]; b = box(el); if (b.width < 34 || b.top < 104 || b.bottom > T.H - 8 || b.left < 0 || b.right > T.W + 2) continue;
      at = el.matches('.impact .ln>span,h3.impact') && P.tops(el); at = at ? at[Math.random() * at.length | 0] : [b.width * rnd(.12, .88), 0]; x = b.left + at[0]; y = b.top + at[1] - 13; if (Math.hypot(x - me.tx, y - me.ty) < 110 || (T.pointer && Math.hypot(x - T.px, y - T.py) < 130)) continue;
      return { el: el, x: at[0], y: at[1] - 13 };
    }
  }
  var MOODS = ['note', 'heart', 'star', 'tall', 'flat', 'bolt'], SHOWS = {
    /* each on its own: it hops from letter to button to card, and they play in a corner of their own */
    apart: function (t, dt, a) {
      var b, q, near = T.pointer ? Math.hypot(T.px - me.x, T.py - me.y) : 999;
      if (Swarm.playing() && (!P.away || t > a.move || (T.pointer && Math.hypot(T.px - P.away.x, T.py - P.away.y) < 105))) { if (P.away && t < a.move) { P.burst(700, P.away.x, P.away.y); voice('chirp', 17); } P.away = room(small ? 62 : 100); a.move = t + rnd(5, 7); }
      if (!a.at || t > a.next || (near < 58 && me.fast > 60)) { q = a.at && t < a.next; a.at = perch(); a.n = (a.n || 0) + 1; a.next = t + rnd(1.7, 2.9); if (!a.at) { a.at = null; b = room(50); hop('air' + a.n, b, 80); return t < a.len; } if (q) { voice('chirp', 19); A.jolt(1.3); } }      // caught: off to somewhere else
      b = box(a.at.el); if (b.top < 60 || b.bottom > T.H) { a.next = 0; return t < a.len; }
      if (hop('perch' + a.n, { x: b.left + a.at.x, y: b.top + a.at.y }, rnd(70, 71)) && a.k !== a.n) { a.k = a.n; if (a.at.el.matches('.btn,.chip,.dock,.sound,.sw')) tap(a.at.el); if (Math.random() < .5) { A.wear(MOODS[Math.random() * 6 | 0], .9); voice('boing', 6 + a.n % 5, .07); } }
      return t < a.len;
    },
    /* the games of the pair, far from the pointer. Come too near and they run */
    together: function (t, dt, a) {
      var near = T.pointer ? Math.hypot(T.px - me.x, T.py - me.y) : 999; if (!a.p || (near < 84 && t > a.t2)) { if (a.p) { a.n = (a.n || 0) + 1; A.splash(4, 300); voice('chirp', 18); } a.p = room(small ? 66 : 112); a.t2 = t + .9; jump = null; }
      if (hop('there', { x: a.p.x, y: a.p.y }, 110)) A.roam(a.p.x + Math.sin(t * .9) * 26 * S, a.p.y + Math.sin(t * 1.4) * 16 * S, 60); return t < a.len && !(a.n > 3);
    },
    /* a rope from the header with a tyre at its end */
    swing: function (t, dt, a) {
      var full = Math.min(T.H * .44, 340, (T.W - 96) / 1.8), L = full * T.smooth(t / .6), i, h, x, y;
      if (!a.x) { a.x = T.clamp(side(.2, .36), full * .87 + 44, T.W - full * .87 - 44); a.d = a.x > T.W / 2 ? -1 : 1; a.a = a.v = 0; }
      for (i = 4, h = dt / i; i--;) { a.v += (-1900 / full * Math.sin(a.a) - .1 * a.v + (t > 1.2 && t < 7.4 && Math.abs(a.a) < .5 && Math.abs(a.v) < Math.sqrt(1800 / full) ? (a.v < 0 ? -2.6 : 2.6) : 0)) * h; a.a += a.v * h; } if (t > 1.1 && !a.go) { a.go = 1; a.v = 1.2 * a.d; voice('boing', 3); }
      x = a.x + Math.sin(a.a) * L; y = 58 + Math.cos(a.a) * L; if (a.off || t > 11 || (t > 8 && a.a * a.d > .9)) return leave(a, 170, x, y);
      P.cast = function (i, o, b, n) { var m = n - 7, k, c; if (i < m) { k = (i + .5) / m; c = a.a - a.v * .2 * k * (1 - k); put(o, a.x + Math.sin(c) * L * k, 58 + Math.cos(c) * L * k, .95, 9, 460, 3.3); } else { c = (i - m) * TAU / 7 + a.a; put(o, x + Math.cos(c) * 18 * S, y + 8 + Math.sin(c) * 18 * S, 1.1, 11, 460, 3.2); } };
      ride('swing', x, y + 2, 90, .8); return true;
    },
    /* pulled back in a sling, and off, from wall to wall, the others after it like the tail of a comet */
    sling: function (t, dt, a) {
      if (!a.x) { a.x = side(.24, .4); a.d = a.x > T.W / 2 ? -1 : 1; a.y = ground(130 * S); } var y0 = a.y - 98 * S, w = 60 * S, k = T.smooth((t - 1.1) / 1), an = .66 * a.d, i, h, hit;
      if (!a.v) {
        a.px = a.x - Math.sin(an) * k * 118 * S + rnd(-2, 2) * k; a.py = y0 + Math.cos(an) * k * 66 * S; if (hop('sling', { x: a.x, y: y0 }, 100, .8) && t > 1.1) A.roam(a.px, a.py, 0); A.heat(.8 * k); if (k > .1) A.wear('flat', .1);
        P.cast = function (i, o, b, n) { var s = i % 2 ? 1 : -1, j = i >> 1, q; if (i < 10) return put(o, a.x + s * (w + (j === 4 ? 4 : 0)), y0 + (4 - j) * 19 * S, 1.25 - .05 * j, 8, 420, 3.2); q = (i - 9.5) / (n - 10) * 2 - 1; s = q < 0 ? -1 : 1; q = Math.abs(q); put(o, T.mix(t > 1.1 ? a.px : a.x, a.x + s * w, q), T.mix(t > 1.1 ? a.py + 8 : y0 + 12, y0, q), .85, 9, 640, 3); };
        if (t > 2.5) { a.v = [Math.sin(an) * 1500 * (small ? .7 : 1), -Math.cos(an) * 1500 * (small ? .8 : 1)]; a.t1 = t; a.n = 0; A.jolt(1.6); voice('boing', 9, .16); } return true;
      }
      if (a.off || t - a.t1 > 4.2 || a.n > 9) return leave(a, 70);
      for (i = Math.ceil(dt / .008), h = dt / i; i--;) { a.v[1] += 700 * h; a.px += a.v[0] * h; a.py += a.v[1] * h; hit = 0; if (a.px < 17 && a.v[0] < 0 || a.px > T.W - 17 && a.v[0] > 0) { a.v[0] *= -.95; hit = 1; } if (a.py < 84 && a.v[1] < 0 || a.py > floor() && a.v[1] > 0) { a.v[1] *= -.95; hit = 1; } if (hit) { a.n++; A.jolt(1.5); A.splash(4, 340); voice(a.n % 2 ? 'boing' : 'pop', 5 + a.n % 7, .13); } }
      A.roam(a.px, a.py, 0); P.cast = P.tail; return true;
    },
    /* a hamster and its wheel */
    wheel: function (t, dt, a) {
      var r = 60 * S + 6, y = (a.y = a.y || ground(130 * S)) - r, th, loop = t > 7.2 ? T.smooth((t - 7.2) / 1.4) * 2 * TAU : 0, x; if (!a.d) { a.d = T.pointer && T.px < T.W / 2 ? -1 : 1; a.x = a.d > 0 ? r + 26 : T.W - r - 26; a.v = a.q = 0; }
      if (t > 1) { a.v = T.damp(a.v, a.d * 480 * S * T.clamp((t - 1) / 2), 2.4); a.x += a.v * dt; a.q += a.v * dt / r; if (a.d > 0 ? a.x > T.W - r - 14 : a.x < r + 14) { a.d *= -1; a.v *= -.55; A.jolt(1.4); voice('boing', 4); } }
      th = T.clamp(a.v * .0017, -.8, .8) + loop * (a.v < 0 ? -1 : 1); x = a.x + Math.sin(th) * (r - 20); if (a.off || t > 8.7) return leave(a, 190, a.x, y);
      P.cast = function (i, o, b, n) { var c = i * TAU / n + a.q; put(o, a.x + Math.cos(c) * r, y + Math.sin(c) * r, 1.15, 9, 560, 3.3); }; ride('wheel', x, y + Math.cos(th) * (r - 20) - Math.abs(Math.sin(T.t * 13)) * 4 * (t > 1 ? 1 : 0), 100, .8); return true;
    },
    /* the dragon is after it, until it sits on its neck */
    dragon: function (t, dt, a) {
      function way(u) { return [T.W * (.5 + .4 * Math.sin(u)), T.mix(90, floor(), .5 + .34 * Math.sin(u * 2.1 + 1))]; }
      if (!a.way) { a.u = rnd(0, 6); a.way = []; } a.u += dt * (small ? 1.25 : 1); var h = way(a.u), q, u = t - 4.4; if (!a.way[0] || Math.hypot(h[0] - a.way[0][0], h[1] - a.way[0][1]) > 3) { a.way.unshift(h); if (a.way.length > 170) a.way.pop(); }
      if (a.off || t > 9.6) return leave(a, 150);
      P.cast = function (i, o, b, n) {
        var m = n > 20 ? 8 : 6, j = i - (n - m), s, f, p; if (j < 0) { p = P.along(i * 9.4 * S, a.way); f = Math.sin(T.t * 7 - i * .5) * 3; put(o, p[0] - p[3] * f, p[1] + p[2] * f, i ? 1.75 - 1.15 * i / (n - m) : 2.3, 13, 480, 3.8); if (!i) b.hot = 1; return; }
        s = j % 2 ? 1 : -1; j = (j >> 1) + 1; p = P.along(40 * S, a.way); f = Math.sin(T.t * 8.5) * .8; put(o, p[0] - p[3] * s * j * 11.5 * S * Math.cos(f) - p[2] * j * 4, p[1] + p[2] * s * j * 11.5 * S * Math.cos(f) - Math.sin(f) * j * 12 * S - p[3] * j * 4, 1.3 - .16 * j, 18, 420, 3.6);
      };
      if (u < 0) { q = way(a.u + (small ? .5 : .33) + .12 * Math.sin(t * 2)); ride('flee', q[0], q[1], 40, .6); if (Math.sin(t * 5) > .8) A.wear('star', .12); if (Math.sin(t * 9) > .97) voice('chirp', 18, .06); }
      else { q = P.along(26 * S, a.way); if (ride('neck', q[0], q[1] - 17 * S, 120, .55) && !a.on) { a.on = 1; voice('boing', 10, .15); A.wear('heart', .9); } } return true;
    },
    /* catch, with a drop that is molten: the swarm has made itself a glove */
    glove: function (t, dt, a) {
      if (!a.g) { a.d = T.pointer && T.px > T.W / 2 ? 1 : -1; a.g = { x: T.W / 2 + a.d * T.W * (small ? .3 : .34), y: T.H * .44 }; a.c = { x: T.W / 2 - a.d * T.W * (small ? .3 : .34), y: T.H * .46 }; a.t0 = 1.3; a.len = 1.05; a.to = 1; a.n = 0; a.grip = 0; }
      var u = (t - a.t0) / a.len, p = a.to > 0 ? a.g : a.c, q = a.to > 0 ? a.c : a.g, k = T.clamp(u), x = T.mix(p.x, q.x, k), y = T.mix(p.y, q.y, k) - 4 * T.H * .2 * k * (1 - k); a.grip = T.damp(a.grip, 0, 6);
      if (u > 1) { if (a.to > 0) { A.heat(.9); A.jolt(1.3); A.push(-a.d * 420, 0); } else a.grip = 1; voice('pop', 8 + a.n, .14); a.to *= -1; a.t0 = t + .12; a.len = Math.max(.52, a.len * .88); a.n++; } if (a.off || a.n > 7) return leave(a, 140, a.g.x, a.g.y);
      P.cast = function (i, o, b, n) { if (!i) { b.hot = 1; return put(o, x, y, 2.1, 18, 900, 3.4); } var c = (a.d > 0 ? 3.1416 : 0) + .62 - .4 * a.grip + (i - 1) / (n - 2) * (TAU - 1.24 + .8 * a.grip), r = (36 - 9 * a.grip) * S; put(o, a.g.x + Math.cos(c) * r, a.g.y + Math.sin(c) * r + Math.sin(T.t * 3) * 5, 1.1, 10, 300, 3.3); };
      hop('catch', { x: a.c.x, y: a.c.y + Math.sin(T.t * 3.4) * 6 }, 110); return true;
    },
    /* they are the pins */
    bowl: function (t, dt, a) {
      if (!a.d) { a.d = T.pointer && T.px > T.W * .5 ? -1 : 1; a.p = T.W * (a.d > 0 ? (small ? .6 : .7) : (small ? .4 : .3)); a.s = T.W * (a.d > 0 ? .12 : .88); a.x = a.s; a.y = ground(74 * S); } var y = a.y, k, u;
      if (t < 1.4) { hop('lane', { x: a.s, y: y - 8 }, 120, .8); a.x = a.s; }
      else if (t < 2.3) { a.x = a.s - a.d * 40 * S * T.smooth((t - 1.4) / .8) + rnd(-1.5, 1.5); A.roam(a.x, y - 8, 0); A.wear('flat', .1); }
      else if (!a.hit) { a.x += a.d * 1250 * (small ? .6 : 1) * dt; A.wear('gulp', .1); A.roam(a.x - 7, y - 33, 0); if ((a.p - a.x) * a.d < 14) { a.hit = t; a.boom = T.t; A.jolt(1.8); A.splash(6, 460); voice('boing', 2, .18); for (k = 0; k < 4; k++) setTimeout(voice, 50 * k + 30, 'pop', 6 + k * 3, .13); } }
      else { u = t - a.hit; if (a.off || u > 3.8) return leave(a, 180, T.W / 2, T.H * .4); if (u < .5) { a.x += a.d * 260 * (1 - u * 2) * dt; A.roam(a.x, y - 10, 0); jump = null; } else if (u > 1.5) hop('joy' + Math.floor((u - 1.5) / .55), { x: a.x, y: y - 10 }, 56, .5); else A.roam(a.x, y - 10, 200); if (u > 1.3) { draw('tick', T.W / 2, T.H * .42, small ? 44 : 70, u - 1.3); return true; } }
      P.cast = function (i, o, b, n) { var m = Math.floor(n / 3), j = Math.min(m - 1, i / 3 | 0), l = i - j * 3; if (a.boom === T.t) { b.free = rnd(.8, 1.15); b.fall = 1700; b.vx = a.d * rnd(120, 950); b.vy = -rnd(260, 1050); } put(o, a.p + a.d * j * 17 * S, y - 2 - l * 10 * S, [1.45, 1.1, .85][l] || .8, 8, 420, 2.4); }; return true;
    },
    /* higher every time */
    net: function (t, dt, a) {
      if (!a.x) { a.x = side(.22, .38); a.n = 0; a.y = ground(74 * S); } var y = a.y - 50 * S, w = 116 * S, G = 2300, high = [.14, .28, .44, .6, .76][Math.min(4, a.n)] * (y - 100), v = Math.sqrt(2 * G * high), long = 2 * v / G, u, d, up;
      if (!a.t0) { if (hop('net', { x: a.x, y: y - 10 }, 130, .8)) { a.t0 = t + .13; a.hit = t; voice('boing', 3); } } else {
        u = t - a.t0; if (u > long) { a.n++; a.hit = t; a.t0 = t + .13; u = -.13; A.jolt(1.4); voice('boing', 3 + a.n * 2, .15); } if (a.off || a.n > 4) return leave(a, 210, a.x, y);
        up = u < 0 ? -30 * Math.sin(-u / .13 * 3.1416) : v * u - G / 2 * u * u; A.roam(a.x + Math.sin(t * 1.3) * 8, y - 10 - up, 0); if (Math.abs(u - long / 2) < .17) A.wear(['tall', 'star', 'heart', 'note', 'bolt'][a.n], .08);
      }
      d = t - (a.hit === undefined ? -9 : a.hit); d = 36 * Math.exp(-6 * d) * Math.cos(d * 21);
      P.cast = function (i, o, b, n) { if (i < 6) return put(o, a.x + (i % 2 ? 1 : -1) * w, y + ((i >> 1) + 1) * 15 * S, 1.2, 8, 420, 3.2); var k = (i - 5.5) / (n - 6) * 2 - 1; put(o, a.x + k * w, y + d * Math.exp(-k * k * 5), 1, 9, 620, 3.3); }; return true;
    },
    /* not from here */
    saucer: function (t, dt, a) {
      if (!a.g) { a.g = room(60); a.d = a.g.x > T.W / 2 ? -1 : 1; a.x = a.d > 0 ? -90 : T.W + 90; a.y = 120; a.vx = a.vy = 0; } var p, gx, gy, k = T.smooth((t - 3) / 1.3), i, h;
      if (a.off || t > 9.4) return leave(a, 6, a.x, a.y);
      if (t < 4.6) { gx = a.g.x; gy = Math.max(118, a.g.y - 165 * S); } else if (t < 8.2) { gx = T.W * (.5 + .37 * Math.sin(t * 2.3)); gy = 150 + (T.H * .3) * (.5 + .5 * Math.sin(t * 3.7)); } else { gx = T.pointer ? T.px : T.W / 2; gy = Math.max(118, (T.pointer ? T.py : T.H * .5) - 150); }
      for (i = 3, h = dt / i; i--;) { a.vx += ((gx - a.x) * 17 - a.vx * 6.4) * h; a.vy += ((gy - a.y) * 17 - a.vy * 6.4) * h; a.x += a.vx * h; a.y += a.vy * h; }
      p = T.clamp(a.vx * .0007, -.5, .5); if (t > 1.6 && !a.hum) { a.hum = 1; voice('chirp', 4, .14); voice('chirp', 9, .1); }
      if (t < 3) { hop('grass', a.g, 80); if (t > 2) A.wear('tall', .1); } else { A.size(1.4 - .75 * k); if (t < 4.4) { A.jolt(.5); if (!a.up) { a.up = 1; voice('boing', 12, .12); } } A.roam(T.mix(a.g.x, a.x, k) + (1 - k) * Math.sin(t * 22) * 4, T.mix(a.g.y, a.y - 9 * S, k), 0); }
      P.cast = function (i, o, b, n) {
        var m = Math.round(n * .27), beam = t > 2.3 && t < 4.4 ? 5 : 0, c, x, y, j; if (i >= n - beam) { j = (T.t * 1.4 + (i - n) / 5) % 1; put(o, T.mix(a.g.x, a.x, j) + Math.sin(j * 9 + i) * 7, T.mix(a.g.y, a.y + 12, j), .75, 9, 700, 3); b.hot = 1; return; }
        if (i < m) { c = 3.1416 + (i + .5) / m * 3.1416; x = Math.cos(c) * 27; y = Math.sin(c) * 25; } else { c = (i - m) / (n - beam - m) * TAU + T.t * 2.6; x = Math.cos(c) * 62; y = Math.sin(c) * 11 + 3; if ((i - m) % 5 === 0) b.hot = 1; } x *= S; y *= S;
        put(o, a.x + x * Math.cos(p) - y * Math.sin(p), a.y + x * Math.sin(p) + y * Math.cos(p), i < m ? 1.1 : 1.2 + .25 * Math.sin(c), 18, 620, 3.6);
      }; return true;
    }
  }, FREE = { apart: 3, together: 3, swing: 2, sling: 2, wheel: 2, dragon: 2, glove: 2, bowl: 2, net: 2, saucer: 2 };

  /* ---------- who does what now ---------- */
  function start(a, t) { act = { stop: t ? a : null, name: t ? a.name : a, run: t ? a.run : SHOWS[a], all: !t && a !== 'apart', t: T.t, len: rnd(8.5, 12), move: 0, t2: 0, next: 0 }; jump = spot = null; if (t) tries[a.name] = (tries[a.name] || 0) + 1; else last = [a, last[0], last[1]]; }
  function stop() { if (act && act.stop && T.t - act.t > 2.4) seen[act.name] = 1; act = null; jump = null; P.cast = P.away = null; A.size(1.4); wait = T.t + (touch ? rnd(5, 8) : rnd(4.5, 7)); }
  function pick() { var list = [], k, i; for (k in FREE) if (last.indexOf(k) < 0) for (i = FREE[k]; i--;) list.push(k); return Swarm.playing() ? list[Math.random() * list.length | 0] : 'apart'; }
  window.addEventListener('pointerdown', function (e) {
    touched = T.t; quiet = Math.max(quiet, T.t + (e.target.tagName === 'INPUT' ? 8 : touch ? 1.7 : .9)); TOUR.forEach(function (s) { var el = s.el(); if (el && el.contains(e.target)) seen[s.name] = 1; });      // who uses a thing needs no showing
    if (act) stop(); else wait = Math.max(wait, T.t + 3.5);
  }, { passive: true });
  ['keydown', 'input'].forEach(function (k) { document.addEventListener(k, function (e) { if (e.key === 'Tab') keys = true; quiet = T.t + (/INPUT/.test(e.target.tagName) ? 7 : 2); }); });                // never while somebody writes
  window.addEventListener('pointermove', function () { keys = false; }, { passive: true });
  A.hear(function (what) { if (what === 'born') { born = T.t; wait = T.t + 9; } });                  // first they say hello, then they may play

  T.add(function (dt) {
    if (!P.born || T.tired || !root.classList.contains('alive') || !root.classList.contains('swarming')) { if (act) stop(); return; }
    var now = T.t, el, playing = Swarm.playing(), s, b, on, few = 0, resting = touch ? now - touched : me.still;
    calm = Math.abs(T.vy) < 50 ? calm + dt : 0; if (touch && /INPUT/.test(document.activeElement.tagName)) quiet = Math.max(quiet, now + 1); if ((keys && document.activeElement !== document.body) || (window.Grown && Grown.pull > .12)) quiet = Math.max(quiet, now + 1);
    if (act) {
      s = act.stop; el = s && s.el(); b = el && box(el); rush = Math.abs(T.vy) > (s ? 2600 : 1300) ? rush + dt : 0; on = now > quiet && rush < .1 && !(act.all && !playing) && (!s || (b && b.bottom > (s.loose ? 8 : 50) && b.top < T.H - 30));
      if (!s && calm > .45 && due()) on = false;                             // something to show comes before play
      if (on && now - act.t > .02) on = act.run(now - act.t, dt, act, b); if (!on) { stop(); if (s) wait = now + 2.6; }
    } else if (now > quiet && calm > .45) {
      if ((s = due())) start(s, true); else if (now > wait && resting < (touch ? 80 : 45) && (playing || Math.random() < .3)) start(pick()); else if (now > wait) wait = now + 2;
    }
    /* the pointer rests, or points at something, while they are away: some of them come. Only a word needs every one of them */
    hugged = me.hug ? hugged + dt : 0; if (act && playing && !touch && T.pointer && now - whole > .1 && (hugged > .3 || (me.still > REST && (me.still - REST) % 9 < 5.8))) few = 7; P.few = few;
    if (told.text && told.t !== now) { told.text = ''; bubble.classList.remove('on'); }
  }, 11);

  window.Duo = { get name() { return act ? act.name : ''; }, seen: seen, play: function (n) { var s = TOUR.filter(function (x) { return x.name === n; })[0]; stop(); quiet = 0; start(s || n, !!s); }, stop: stop };
})();
