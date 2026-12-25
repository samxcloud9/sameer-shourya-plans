/* The page arrives in a script nobody knows, and light translates it.
   Glyphs.set(el, text, {by:'word', now:true})  puts new text in, translated as soon as it can be seen; returns how long that takes in ms.
                                      by:'word' for long text, now:true begins at once, seen or not
   Glyphs.play(el, {by:'word'})       translates the text that is there, again if need be
   Glyphs.split(el)                   only cuts: returns the letter spans, dim signs, each turns English when it gets the class "on"
   How a sign turns is in css/script.css. Here: cutting, aiming, and the light's path (window.Beam). */
(function () {
  var T = window.Tick, doc = document, $ = function (id) { return doc.getElementById(id); };
  if (T.reduce) {                                               // no motion: English, at once
    window.Glyphs = {
      set: function (el, text) { el.textContent = text; if (el.hasAttribute('aria-label')) el.setAttribute('aria-label', text); return 0; },
      play: function () { return 0; }, split: function () { return []; }
    };
    return;
  }
  var B = { x: 0, y: 0, spread: 0, power: 0 };                  // our request for light: one object, reused
  var open = [], soon = [], signs = false, voiced = false, arrived = false;
  function release() { if (window.Beam === B) window.Beam = null; }

  /* ---------- cutting ---------- */
  function unit(R, c, w) {
    var g = doc.createElement('span'), i = doc.createElement('i');
    g.className = R.byWord ? 'g wd' : 'g'; g.setAttribute('data-g', c); i.textContent = c; g.appendChild(i);
    R.L.push({ el: g, c: c, w: w, x: 0, y: 0, l: 0, r: 0, t: 0, b: 0, v: .34, o: .34, on: false, over: false });
    return g;
  }
  function cutNode(R, node) {
    [].slice.call(node.childNodes).forEach(function (n) {
      if (n.nodeType === 1) { if (!/\b(sr|seat)\b/.test(n.className)) cutNode(R, n); return; }
      if (n.nodeType !== 3 || !n.nodeValue.trim()) return;
      var f = doc.createDocumentFragment();
      n.nodeValue.match(/\s+|[^\s-]+-?|-/g).forEach(function (s) {  // a line may still break after a hyphen
        if (/^\s/.test(s)) { f.appendChild(doc.createTextNode(' ')); return; }
        var w = { el: doc.createElement('span'), a: R.L.length, z: 0, x: 0, y: 0, half: 0, from: 0, u: 0 }; w.el.className = 'w';
        (R.byWord ? [s] : Array.from(s)).forEach(function (c) { w.el.appendChild(unit(R, c, R.W.length)); });
        w.z = R.L.length - 1; R.W.push(w); f.appendChild(w.el);
      });
      node.replaceChild(f, n);
    });
  }
  function cut(el, opts, text) {
    var R = el._xeno = { el: el, L: [], W: [], byWord: !!(opts && opts.by === 'word'), centre: false, on: false, known: false, timer: 0, ms: 0, late: 0, age: 0, now: false, fresh: false };
    var plain = (text === undefined ? el.textContent : text).replace(/\s+/g, ' ').trim(), head = /^H[1-6]$/.test(el.tagName);
    cutNode(R, el);
    [].forEach.call(el.children, function (c) { c.setAttribute('aria-hidden', 'true'); });
    if (head) { if (text !== undefined || !el.hasAttribute('aria-label')) el.setAttribute('aria-label', plain); }
    else if (!el.hasAttribute('aria-label') && el.getAttribute('aria-hidden') !== 'true') {
      var s = doc.createElement('span'); s.className = 'sr'; s.textContent = plain; el.insertBefore(s, el.firstChild);
    }
    el.classList.toggle('byword', R.byWord); el.classList.remove('on', 'done', 'wave'); el.classList.add('gx');
    open.push(R); if (voiced) tune(R);
    return R;
  }

  /* ---------- the typeface keeps its own spacing: pairs are kerned as they were, words of signs are made as wide as their word ---------- */
  var pen = doc.createElement('canvas').getContext('2d'), sizes = {};
  function wide(font, s) { var k = font + '|' + s; if (sizes[k] === undefined) { pen.font = font; sizes[k] = pen.measureText(s).width; } return sizes[k]; }
  function tune(R) {
    var cs = getComputedStyle(R.el), font = cs.fontWeight + ' 100px ' + cs.fontFamily; R.centre = cs.textAlign === 'center';
    R.L.forEach(function (l, i) {
      if (R.byWord) { if (signs) l.el.style.setProperty('--z', Math.min(.8, wide(font, l.c) / wide('400 100px Xeno', l.c)).toFixed(3)); return; }
      var p = R.L[i - 1]; if (!p || p.w !== l.w) return;
      var k = Math.round((wide(font, p.c + l.c) - wide(font, p.c) - wide(font, l.c)) * 10) / 1000;
      l.el.style.marginLeft = k ? k + 'em' : '';
    });
  }
  function retune() { open.forEach(tune); T.remeasure(); }
  doc.fonts.load('400 20px Xeno', 'a').then(function (f) { signs = f.length > 0; if (voiced) retune(); }, function () {});
  doc.fonts.load('200 20px Unbounded', 'We').then(function () { voiced = true; retune(); }, function () { voiced = true; });

  /* ---------- a heading: light passes over it, from the middle outwards when it is centred, otherwise along its lines ---------- */
  function aim(R, wait) {
    var L = R.L, n = L.length, far = 1, last = 0, line = 0, y = null;
    if (R.byWord) { var step = Math.min(34, 700 / n); L.forEach(function (l, i) { last = wait + i * step; l.el.style.setProperty('--d', Math.round(last) + 'ms'); }); R.ms = last + 980; return; }
    var from = R.known ? (R.centre ? R.w / 2 : 0) : (R.centre ? (n - 1) / 2 : 0);
    L.forEach(function (l, i) { far = Math.max(far, Math.abs((R.known ? l.x : i) - from)); });
    L.forEach(function (l, i) {
      if (y !== null && l.y > y + 4) line++; y = l.y;
      var d = wait + Math.abs((R.known ? l.x : i) - from) / far * 330 + line * 70;
      last = Math.max(last, d); l.el.style.setProperty('--d', Math.round(d) + 'ms');
    });
    R.ms = last + 1060;
  }
  function finish(R) {
    clearTimeout(R.timer); R.on = true; R.el.classList.remove('live', 'wait'); R.el.classList.add('on', 'done');
    if (!R.keep) { var i = open.indexOf(R); if (i >= 0) open.splice(i, 1); }
  }
  function begin(R) {
    if (!R || R.on) return; R.on = true; leave(R);
    if (!signs) { finish(R); return; }                          // our script never came: plain English
    aim(R, R.wait || 0); R.el.classList.add('on'); R.timer = setTimeout(finish, R.ms + 60, R);
  }
  function seen(es) { es.forEach(function (e) { if (e.isIntersecting) begin(e.target._xeno); }); }
  var eye = new IntersectionObserver(seen, { rootMargin: '0px 0px -12% 0px' }),   // a heading: once it is well in view
    edge = new IntersectionObserver(seen),                                        // new text: wherever it stands
    calm = new IntersectionObserver(function (es) {                               // a heading that comes to rest at the foot of the screen: a moment later
      es.forEach(function (e) { var R = e.target._xeno; clearTimeout(R.late); if (e.isIntersecting) R.late = setTimeout(begin, R === M ? 0 : 900, R); });
    }, { threshold: .5 });
  function watch(R) {
    if (!arrived || R.byHand || R.on) return;
    if (R.now) { R.age = 0; soon.push(R); } else if (R.fresh) edge.observe(R.el); else { if (R !== M) eye.observe(R.el); calm.observe(R.el); }
  }
  function leave(R) { clearTimeout(R.late); eye.unobserve(R.el); edge.unobserve(R.el); calm.unobserve(R.el); var i = soon.indexOf(R); if (i >= 0) soon.splice(i, 1); }
  function hurry() { for (var i = soon.length - 1; i >= 0; i--) if (soon[i].age++) begin(soon[i]); }   // signs must have been drawn once before they can turn

  /* back into signs first, softly, then forward again */
  function again(R, go) {
    clearTimeout(R.timer); R.el.classList.remove('done'); if (open.indexOf(R) < 0) open.push(R);
    setTimeout(function () { R.on = false; R.el.classList.remove('on'); R.L.forEach(function (l) { l.on = false; l.el.classList.remove('on'); }); T.remeasure(); R.timer = setTimeout(go, 760); }, 40);
  }

  window.Glyphs = {
    set: function (el, text, opts) {
      var R = el._xeno; text = String(text);
      if (R) { clearTimeout(R.timer); leave(R); if (open.indexOf(R) >= 0) open.splice(open.indexOf(R), 1); }
      el.textContent = text; if (!text.trim()) { el._xeno = null; el.classList.remove('gx', 'on', 'done'); return 0; }
      R = cut(el, opts, text); R.wait = R.byWord ? 0 : 140; R.fresh = true; R.now = !!(opts && opts.now); T.remeasure(); watch(R);
      return R.byWord ? Math.min(34 * R.L.length, 700) + 980 : 1580;
    },
    play: function (el, opts) {
      var R = el._xeno;
      if (!R) { R = cut(el, opts); T.remeasure(); watch(R); return 1440; }
      if (R === H) { again(H, sweep); return 4200; }
      again(R, function () { begin(R); }); return 2240;
    },
    split: function (el) { var R = el._xeno || cut(el); R.byHand = true; leave(R); return R.L.map(function (l) { return l.el; }); }
  };

  /* ---------- who gets translated ---------- */
  var hero = $('heroH'), stmt = $('stmt'), mark = $('mark'), brand = doc.querySelector('.brand'), H = null, S = null, M = null, N = null;
  if (hero) { H = cut(hero); H.byHand = H.keep = true; H.phase = 0; H.power = 0; H.lx = 0; H.sec = hero.closest('section'); H.frame = hero.closest('.hero-in') || hero; hero.classList.add('wait', 'live'); }
  if (stmt) { S = cut(stmt); S.byHand = true; S.next = 0; S.u = -1; S.max = -1; S.power = 0; S.sec = stmt.closest('section'); S.frame = stmt.closest('.statement-in') || stmt; stmt.classList.add('read');
    S.L.forEach(function (l) { l.el.style.setProperty('--d', (S.L.indexOf(l) - S.W[l.w].a) * 34 + 'ms'); }); }
  [].forEach.call(doc.querySelectorAll('[data-voice]'), function (el) { if (el !== hero && !el._xeno) cut(el); });
  if (mark) { M = cut(mark); M.keep = true; M.centre = true; }
  if (brand) { N = cut(brand); brand.classList.remove('gx'); N.byHand = true; N.L.forEach(function (l, i) { l.el.style.setProperty('--p', i * 34 + 'ms'); }); }

  /* ---------- measuring: letters are kept relative to their heading, or to the pinned screen it stands in ---------- */
  function measure() {
    var sy = window.scrollY;                                    // Tick.y is still last frame's here
    open.forEach(function (R) {
      if (R === N || (R === H && R.known && sy > 8 && H.wide === T.W)) return;
      var f = (R.frame || R.el).getBoundingClientRect(), k = 0, l, r; R.w = f.width; R.ox = f.left; R.py = f.top + sy; R.ph = f.height; R.known = f.width > 0;
      R.x0 = R.y0 = 1e6; R.x1 = R.y1 = -1e6;
      for (; k < R.L.length; k++) {
        l = R.L[k]; r = l.el.getBoundingClientRect(); l.l = r.left - f.left; l.r = r.right - f.left; l.t = r.top - f.top; l.b = r.bottom - f.top; l.x = (l.l + l.r) / 2; l.y = (l.t + l.b) / 2;
        if (l.l < R.x0) R.x0 = l.l; if (l.r > R.x1) R.x1 = l.r; if (l.t < R.y0) R.y0 = l.t; if (l.b > R.y1) R.y1 = l.b;
      }
      if (R.sec) { r = R.sec.getBoundingClientRect(); R.sy = r.top + sy; R.sh = r.height; }
      if (R === H) { H.wide = T.W; H.off = sy > 8; }
      if (R === S) path();
    });
  }
  function pinned(R) { var t = R.sy - T.y; return t > 0 ? t : Math.min(0, t + R.sh - R.ph); }  // where a sticky screen stands now
  doc.addEventListener('DOMContentLoaded', function () { T.measure(measure); });               // after everyone else, so sizes are final

  /* ---------- the headline ---------- */
  function sweep() { H.phase = 1; H.t0 = T.t; H.pace = 0; H.lx = H.ox + H.x0; H.left = H.L.length; hero.classList.remove('wait'); hero.classList.add('live'); clearTimeout(H.timer); H.timer = setTimeout(settled, 3500); }
  function settled() { H.L.forEach(function (l) { l.on = true; }); H.phase = 2; release(); finish(H); }
  function turn(l) { l.on = true; H.left--; l.el.classList.add('on'); }
  function ease(k) { return .3 * k + .7 * k * k * (3 - 2 * k); }
  function headline(dt) {
    var F = window.Flight && Flight.beam, real = F && F.power > .1, L = H.L, i, l, q, want, top = pinned(H);
    if (H.off && T.y < 8) { H.off = false; T.remeasure(); }
    if (H.phase === 1) {
      var t = T.t - H.t0, k = T.clamp((t - 1.2) / 1.85), span = H.x1 - H.x0, lx;
      B.x = H.ox + H.x0 - span * .04 + span * 1.08 * ease(k); B.y = top + (H.y0 + H.y1) / 2; B.spread = T.clamp(T.W * .095, 58, 170); B.power = T.clamp((t - .9) / .3); window.Beam = B;   // the craft opens its light 1.2 s after 'hero-ready', at the first letter
      lx = real ? T.mix(Math.min(F.x, B.x + 30), B.x, T.clamp((t - 2.75) / .3)) : B.x;            // where the light really is; a light that dawdles is overtaken at the end
      H.pace = T.damp(H.pace, T.clamp((lx - H.lx) / dt, 0, span * 1.2), 9);                       // how fast the light goes: a letter needs .3 s to its focus, which should lie in the middle of the light
      var lead = 20 + H.pace * .3;
      H.lx = lx; H.power = real ? F.power : B.power;
      if (t > 1.2) for (i = 0; i < L.length; i++) if (!L[i].on && H.ox + L[i].x < lx + lead) turn(L[i]);
      if (!H.left && t > 3.1) { release(); H.phase = 2; clearTimeout(H.timer); H.timer = setTimeout(settled, 1300); }
    } else {
      H.power = T.damp(H.power, real ? Math.min(1, F.power) : 0, 5); if (real) H.lx = T.damp(H.lx, F.x, 6);
      if (H.power < .01 && H.still) return;
    }
    var s = Math.max(B.spread * 1.5, T.W * .15), rate = H.phase === 1 ? 11 : 3; H.still = true;
    for (i = 0; i < L.length; i++) {
      l = L[i]; q = (H.ox + l.x - H.lx) / s; q = Math.exp(-q * q) * H.power;
      want = l.on ? 1 - (H.phase === 1 ? .1 : .3) * (H.power - q) : .34 + .66 * q;
      l.v = T.damp(l.v, want, rate);
      if (Math.abs(l.v - l.o) > .03 || (Math.abs(want - l.v) < .004 && Math.abs(l.o - want) > .004)) { l.o = l.v; l.el.style.opacity = l.v > .995 ? 1 : l.v.toFixed(3); }
      if (Math.abs(want - l.v) > .004) H.still = false;
    }
  }

  /* ---------- the statement: one stop per word, long words take longer, and the light goes out on its way back to the next line ---------- */
  function path() {
    var u = 0, p = null;
    S.W.forEach(function (w) {
      var a = S.L[w.a], z = S.L[w.z]; w.x = (a.l + z.r) / 2; w.y = (a.t + a.b) / 2; w.half = (z.r - a.l) / 2;
      if (p && w.y > p.y + 4) u += 4; w.from = u; w.u = u + (w.z - w.a + 1) / 2; u += w.z - w.a + 2; p = w;
    });
  }
  function readOn(w) { w.el.classList.add('on'); setTimeout(function () { w.el.classList.add('done'); }, (w.z - w.a) * 34 + 1180); }
  function reading(dt) {
    var top = S.sy - T.y, way = S.sh - S.ph, p = way > 40 ? -top / way : (top < T.H * .4 ? 1 : -1), W = S.W, n = W.length;
    if (top > T.H || top + S.sh < 0 || p < -.08) { if (S.power) { S.power = 0; release(); } return; }
    if (!signs) { for (; S.next < n; S.next++) { W[S.next].el.classList.add('on', 'done'); } return; }
    var goal = T.mix(W[0].u, W[n - 1].u, T.clamp((p + .08) / .84)), step = 130 * dt; if (S.u < 0) S.u = W[0].u;
    S.u += T.clamp((goal - S.u) * (1 - Math.exp(-7 * dt)), -step, step); if (S.u > S.max) S.max = S.u;
    while (S.next < n && W[S.next].from <= S.max + 1) { readOn(W[S.next++]); if (S.next < n) W[S.next].el.classList.add('near'); }
    while (S.k < n - 2 && W[S.k + 1].u < S.u) S.k++; while (S.k > 0 && W[S.k].u > S.u) S.k--;
    var a = W[S.k], b = W[Math.min(S.k + 1, n - 1)], f = b === a ? 0 : T.smooth((S.u - a.u) / (b.u - a.u)), lit = p < .86 ? (b.y > a.y + 4 ? 1 - .9 * Math.sin(Math.PI * f) : 1) : 0;
    S.power = T.damp(S.power, lit, 9);
    if (S.power < .02) { if (!lit) { S.power = 0; release(); } return; }
    B.x = S.ox + T.mix(a.x, b.x, f); B.y = pinned(S) + T.mix(a.y, b.y, f); B.spread = T.mix(a.half, b.half, f) + 26; B.power = S.power; window.Beam = B;
  }
  if (S) S.k = 0;

  /* ---------- under the mouse ---------- */
  function peek(l, i) { if (l.el.classList.contains('peek')) return; l.el.classList.add('peek'); if (window.Sound && Sound.on) Sound.letter(i, T.px); }
  function hover(R, top) {
    var x = T.px - R.ox, y = T.py - top, a = R.hx === null ? x : R.hx, i, l, hit;
    if (!T.pointer || y < R.y0 || y > R.y1 || x < R.x0 - 40 || x > R.x1 + 40) { if (R.hx !== null) { R.hx = null; for (i = 0; i < R.L.length; i++) R.L[i].over = false; } return; }
    if (x === a && R.hy === y) return;
    for (i = 0; i < R.L.length; i++) { l = R.L[i]; hit = y >= l.t && y <= l.b && Math.max(a, x) >= l.l && Math.min(a, x) <= l.r; if (hit && !l.over) peek(l, i); l.over = hit && x >= l.l && x <= l.r; }
    R.hx = x; R.hy = y;
  }
  [H, M, N].forEach(function (R) {
    if (!R) return; R.hx = null;
    R.el.addEventListener('animationend', function (e) {
      if (e.animationName !== 'g-letter') return; var g = e.target.parentNode;
      g.classList.remove('peek'); if (R === N && g === N.L[N.L.length - 1].el) brand.classList.remove('wave');
    });
  });
  function wave() { if (signs) brand.classList.add('wave'); }
  if (N) { brand.addEventListener('pointerenter', wave); brand.addEventListener('focus', function () { if (brand.matches(':focus-visible')) wave(); }); }

  /* ---------- arrival ---------- */
  function arrive() {
    if (arrived) return; arrived = true; open.slice().forEach(watch);
    if (!H) return;
    if (!signs || !H.known || T.y > T.H) { H.L.forEach(function (l) { l.v = l.o = 1; l.el.style.opacity = 1; }); settled(); } else sweep();
  }
  window.addEventListener('hero-ready', arrive); setTimeout(arrive, 8000);   // never wait for ever
  T.add(function (dt) {
    if (soon.length) hurry();
    if (H && H.known && H.phase && T.y < T.H * 1.2) { headline(dt); if (H.phase === 2 && T.y < T.H * .35 && !T.touch) hover(H, pinned(H)); }
    if (S && S.known) reading(dt);
    if (M && M.known && M.on && !T.touch && M.py - T.y < T.H) hover(M, M.py - T.y);
  }, 12);
})();
