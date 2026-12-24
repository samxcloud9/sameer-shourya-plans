/* One heartbeat for the whole page. Everything that moves, moves here: same frame, same clock, so nothing drifts, lags or jitters. */
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
  var subs = [], measures = [], last = 0, lenis = null, dirty = true, wide = 0, tall = 0;
  var T = window.Tick = {
    t: 0, dt: 1 / 60, y: window.scrollY, vy: 0, W: innerWidth, H: innerHeight, reduce: reduce, touch: touch,
    px: -9999, py: -9999, pointer: false,                       // the mouse, in viewport pixels; pointer is false on touch or outside the page
    /* fn(dt, t) once a frame, low order first: 10 decide, 50 move the page, 90 draw */
    add: function (fn, order) { subs = subs.concat({ fn: fn, o: order === undefined ? 50 : order }).sort(function (a, b) { return a.o - b.o; }); },
    remove: function (fn) { subs = subs.filter(function (s) { return s.fn !== fn; }); },
    /* fn() before the next frame, and again after anything changes the layout. The only place to read sizes and positions. */
    measure: function (fn) { measures.push(fn); dirty = true; },
    remeasure: function () { dirty = true; },
    /* page position of an element, free of scroll: use inside measure() */
    box: function (el) { var r = el.getBoundingClientRect(); return { x: r.left, y: r.top + window.scrollY, w: r.width, h: r.height }; },
    clamp: function (v, a, b) { a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return v < a ? a : v > b ? b : v; },
    mix: function (a, b, k) { return a + (b - a) * k; },
    smooth: function (k) { k = T.clamp(k); return k * k * k * (k * (k * 6 - 15) + 10); },
    /* moves a towards b at the same pace on every screen; rate 3 floats, 8 follows, 16 snaps */
    damp: function (a, b, rate) { return b + (a - b) * Math.exp(-rate * T.dt); }
  };
  if (!reduce && window.Lenis) lenis = new Lenis({ duration: 1.35, easing: function (t) { return 1 - Math.pow(1 - t, 4); }, smoothWheel: true });
  window.Scroll = {
    lenis: lenis,
    to: function (target, seconds) {
      var y = typeof target === 'number' ? target : T.box(document.querySelector(target)).y;
      if (lenis) lenis.scrollTo(y, { duration: seconds || 1.8 }); else window.scrollTo(0, y);
    }
  };
  if (!touch) {
    window.addEventListener('pointermove', function (e) { T.px = e.clientX; T.py = e.clientY; T.pointer = e.pointerType !== 'touch'; }, { passive: true });
    document.documentElement.addEventListener('pointerleave', function () { T.pointer = false; });
  }
  function size() {
    /* a phone's address bar sliding away is not a new layout: following it would make everything jump */
    if (touch && innerWidth === wide && Math.abs(innerHeight - tall) < 160) return;
    wide = innerWidth; tall = innerHeight; T.W = wide; T.H = tall; dirty = true;
  }
  window.addEventListener('resize', size); size();
  new ResizeObserver(function () { dirty = true; }).observe(document.body);
  document.fonts.ready.then(function () { dirty = true; });
  requestAnimationFrame(function frame(now) {
    T.dt = last ? Math.min(window.__dt || .034, Math.max(.001, (now - last) / 1000)) : 1 / 60; last = now; T.t += T.dt;
    if (lenis) lenis.raf(now);
    if (dirty) { dirty = false; if (lenis) lenis.resize(); measures.forEach(function (fn) { fn(); }); }
    var y = window.scrollY; T.vy = (y - T.y) / T.dt; T.y = y;
    for (var i = 0, s = subs; i < s.length; i++) s[i].fn(T.dt, T.t);
    requestAnimationFrame(frame);
  });
})();
