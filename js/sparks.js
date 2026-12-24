/* The magic trick: type a business name and thousands of sparks fly together to spell it. */
(function () {
  var sec = document.getElementById('magic'), canvas = sec.querySelector('canvas'), g = canvas.getContext('2d'), input = document.getElementById('biz'), go = document.getElementById('bizGo'), label = document.getElementById('bizT');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, HUES = ['#c8f31d', '#c8f31d', '#c8f31d', '#f3f3ea', '#ffc531', '#ff9b54', '#9fd3e6', '#ff8fab'];
  var W, H, dpr, N = 0, dots = [], mx = -999, my = -999, seen = false, running = false, grain = 2, word = 'Your name', timer, before = 0;

  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr;
    N = W < 800 ? 3000 : 8000;
    while (dots.length < N) { var a = Math.random() * 6.283, r = Math.random(); dots.push({ x: W / 2 + Math.cos(a) * W * r, y: H / 2 + Math.sin(a) * H * r, vx: 0, vy: 0, tx: 0, ty: 0, k: .5 + Math.random(), c: HUES[dots.length % HUES.length] }); }
    dots.length = N; dots.sort(function (a, b) { return a.c < b.c ? -1 : 1; });
    spell(word, false);
  }
  /* Draw the word off screen, then give every spark a spot inside the letters. */
  function spell(text, burst) {
    word = text;
    var s = document.createElement('canvas'), c = s.getContext('2d', { willReadFrequently: true }), px = 200, spots = [];
    s.width = W; s.height = H;
    function font() { c.font = '800 ' + px + 'px "Bricolage Grotesque", sans-serif'; if ('fontStretch' in c) c.fontStretch = 'condensed'; }
    var lines = [text.toUpperCase()], words = lines[0].split(' ');
    if (words.length > 1 && (W < 800 || text.length > 14)) { var half = Math.ceil(words.length / 2); lines = [words.slice(0, half).join(' '), words.slice(half).join(' ')]; }
    font(); var wide = Math.max.apply(0, lines.map(function (l) { return c.measureText(l).width; }));
    px = Math.min(px * W * .86 / wide, H * .62 / lines.length); font();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    lines.forEach(function (l, i) { c.fillText(l, W / 2, H * .46 + (i - (lines.length - 1) / 2) * px * .86); });
    var d = c.getImageData(0, 0, W, H).data;
    for (var y = 0; y < H; y += 2) for (var x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 128) spots.push(x, y);
    if (!spots.length) return;
    grain = Math.max(1.4, Math.sqrt(spots.length * 2 / N) * .82); // enough to fill the letters
    dots.forEach(function (p) {
      var i = Math.floor(Math.random() * spots.length / 2) * 2; p.tx = spots[i] + Math.random() * 2; p.ty = spots[i + 1] + Math.random() * 2;
      if (burst) { var a = Math.random() * 6.283, f = 6 + Math.random() * 22; p.vx += Math.cos(a) * f; p.vy += Math.sin(a) * f; }
      if (reduce) { p.x = p.tx; p.y = p.ty; }
    });
    if (reduce) paint(); else wake();
  }
  function paint() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    var colour = ''; dots.forEach(function (p) {
      if (p.c !== colour) g.fillStyle = colour = p.c;
      var ax = Math.abs(p.vx), ay = Math.abs(p.vy), z = grain * (.6 + p.k * .4) / (1 + Math.min(1, (ax + ay) * .08)), long = Math.min(16, Math.max(ax, ay));
      g.fillRect(p.x, p.y, ax > ay ? z + long : z, ax > ay ? z : z + long);
    });
  }
  function wake() { if (seen && !running) { running = true; before = 0; requestAnimationFrame(step); } }
  function step(t) {
    var dt = before ? Math.min(2.5, (t - before) / 16.7) : 1, busy = 0; before = t;
    dots.forEach(function (p) {
      var dx = p.tx - p.x, dy = p.ty - p.y, far = Math.min(1, Math.hypot(dx, dy) / 260);
      /* a pull towards its spot, plus a sideways push while far away, so they arrive in a swirl */
      p.vx += (dx * .012 - dy * .012 * far) * p.k * dt; p.vy += (dy * .012 + dx * .012 * far) * p.k * dt;
      var ax = p.x - mx, ay = p.y - my, q = ax * ax + ay * ay;
      if (q < 12000) { var f = (1 - q / 12000) * 3.4 / (Math.sqrt(q) + 1) * dt; p.vx += ax * f; p.vy += ay * f; }
      var drag = Math.pow(.87, dt); p.vx *= drag; p.vy *= drag; p.x += p.vx * dt; p.y += p.vy * dt;
      busy += Math.abs(p.vx) + Math.abs(p.vy);
    });
    paint();
    running = seen && busy / N > .02; if (running) requestAnimationFrame(step);
  }

  function chord() { if (window.Sound) [0, 4, 7, 9, 12, 14].forEach(function (n, i) { setTimeout(Sound.letter, 250 + i * 70, n); }); }
  function name() { return input.value.trim().replace(/\s+/g, ' '); }
  function offer() {
    var n = name(); label.textContent = n ? (W < 800 ? 'Build it' : 'Build ' + n) : 'Build my site'; label.dataset.t = label.textContent;
    go.href = 'mailto:sameershourya22@gmail.com?subject=' + encodeURIComponent(n ? 'Let\u2019s build the ' + n + ' website' : 'Let\u2019s build my site');
  }
  input.addEventListener('input', function () {
    if (window.Sound) Sound.letter(input.value.length); offer();
    clearTimeout(timer); timer = setTimeout(function () { spell(name() || 'Your name', false); }, 160);
  });
  document.getElementById('bizForm').addEventListener('submit', function (e) { e.preventDefault(); clearTimeout(timer); if (window.Sound) Sound.boom(); spell(name() || 'Your name', !reduce); chord(); input.blur(); });
  sec.addEventListener('pointermove', function (e) { var r = canvas.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; wake(); }, { passive: true });
  sec.addEventListener('pointerleave', function () { mx = my = -999; wake(); });
  new IntersectionObserver(function (es) { var was = seen; seen = es[0].isIntersecting; if (seen) { wake(); if (!was) chord(); } }, { threshold: .3 }).observe(sec);
  var lastW = 0; window.addEventListener('resize', function () { if (canvas.clientWidth !== lastW) { lastW = canvas.clientWidth; size(); } });
  document.fonts.load('800 100px "Bricolage Grotesque"').then(function () { lastW = canvas.clientWidth; size(); }, size);
})();
