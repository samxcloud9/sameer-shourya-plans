/* The pill in the headline is a window. Scrolling opens it to full screen, then each site opens out of the last,
   and the page takes on that site's colour. Clicking the first screen puts the next site in the pill. */
(function () {
  var root = document.documentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hero = document.querySelector('.hero'), stage = hero.querySelector('.hero-in'), oval = document.getElementById('oval');
  var reel = document.getElementById('reel'), shots = [].slice.call(reel.querySelectorAll('.shot')), dock = document.getElementById('dock');
  var names = dock.querySelector('.names'), strip = names.firstElementChild, labels = [].slice.call(strip.children), n = shots.length;
  var START = 1.2, small = matchMedia('(max-width:760px)'), step, last = -1, intro = 0, first = 0, colour = '', LEAD = getComputedStyle(root).getPropertyValue('--lead').trim(), rim = hex(LEAD);
  var wave = 0, time = 0, running = false, before = 0, lastS = 0, wide = '', drop = { x: 0, y: 0, tx: 0, ty: 0, r: 0, goal: 0 }, seat = { x: 0, y: 0, r: 0 }, idle = 1e3;

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(t) { return t * t * (3 - 2 * t); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function site(slot) { return (slot + first) % n; }
  function hex(c) { return [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16); }); }

  var canvas = document.createElement('canvas'); canvas.className = 'glass';
  function pour() { return window.Liquid(canvas, shots.map(function (s) { return s.querySelector('img'); })); }
  var liquid = reduce ? null : pour();
  if (liquid) {
    reel.append(canvas); root.classList.add('liquid');
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); liquid = null; canvas.style.display = 'none'; root.classList.remove('liquid'); draw(); });
    canvas.addEventListener('webglcontextrestored', function () {
      liquid = pour(); if (!liquid) return;
      shots.forEach(function (s) { s.style.visibility = s.style.clipPath = ''; }); canvas.style.display = ''; root.classList.add('liquid'); size();
    });
  }

  function size() {
    step = small.matches ? .6 : .68;
    hero.style.setProperty('--reel', reduce ? 1 : (1 + START + step * (n - 1) + .35).toFixed(2));
    /* where the drop hangs when no pointer is about: over the headline if there is room, or else at the end of its first line */
    var b = stage.getBoundingClientRect(), line = hero.querySelector('h1 .ln'), l = line.getBoundingClientRect(), text = document.createRange(), nav = 72;
    text.selectNodeContents(line); var room = stage.querySelector('.eyebrow').getBoundingClientRect().top - b.top - nav, right = text.getBoundingClientRect().right - b.left;
    seat = room > 230 ? { x: b.width * .56, y: nav + room / 2 + 12, r: Math.min(b.width * .27, room / 2 - 44, 150) }
      : { x: (right + b.width) / 2 + b.width * .03, y: Math.max(nav + 100, l.top - b.top + l.height / 2 - 14), r: Math.max(0, Math.min((b.width - right) / 2 - 44, b.height * .15)) };
    if (drop.r < 1) { drop.x = seat.x; drop.y = seat.y; }
    last = -1; draw(); wake();
  }
  function paint(c) { if (c !== colour) { colour = c; root.style.setProperty('--volt', c); if (window.Alive) Alive.site = hex(c).map(function (v) { return v / 255; }); } }

  /* Without WebGL: show a shot through a plain rounded window. */
  function look(i, x, y, w, h, r, zoom, W, H) {
    var s = shots[i], img = s.querySelector('img');
    s.style.visibility = 'visible';
    s.style.clipPath = 'inset(' + y + 'px ' + (W - x - w) + 'px ' + (H - y - h) + 'px ' + x + 'px round ' + r + 'px)';
    img.style.transform = 'translate(' + (x + w / 2 - W / 2) + 'px,' + (y + h / 2 - H / 2) + 'px) scale(' + Math.max(w / W, h / H) * zoom + ')';
  }

  var passed = 0;
  function draw() {
    var W = stage.clientWidth, H = stage.clientHeight, box = stage.getBoundingClientRect();
    if (!W || !H) return;
    var s = reduce ? 0 : Math.max(0, -hero.getBoundingClientRect().top / H), end = START + step * (n - 1) + .35;
    if (Math.abs(s - lastS) > .0005) { wave = Math.min(1, wave + Math.abs(s - lastS) * 1.6); wake(); }
    lastS = s;
    if (s > end + 1) { if (window.Sound) Sound.reel(0, 0, 0, false); paint(LEAD); root.classList.remove('in-reel'); dock.classList.remove('on'); return; }
    var opened = shots.map(function (_, i) {
      return i ? ease(clamp((s - START - (i - 1) * step) / (step * .8))) : ease(clamp((s - .06) / .9));
    });
    var ow = (small.matches ? .92 : 1.4) + opened[0] * (small.matches ? .1 : .8) + 'em';
    if (!reduce && ow !== wide) oval.style.setProperty('--ow', wide = ow);
    var o = oval.getBoundingClientRect(), edge = liquid ? 0 : Math.max(3, o.height * .05), top = 0, front = 0;
    opened.forEach(function (k, i) { if (k > .5) top = i; if (k > 0) front = i; });

    function windowOf(i) {
      var k = opened[i], w, h;
      if (i) { w = W * k; h = H * Math.pow(k, 1.7); return [(W - w) / 2, (H - h) / 2, w, h, h / 2 * (1 - Math.pow(k, 5))]; }
      w = mix((o.width - edge * 2) * intro, W, k); h = mix(o.height - edge * 2, H, k);
      return [mix(o.left - box.left + edge, 0, k), mix(o.top - box.top + edge, 0, k), w, h, h / 2 * (1 - Math.pow(k, 5))];
    }
    var goal = s < .06 && !first ? hex(LEAD) : hex(shots[site(front)].dataset.colour);
    if (liquid) {
      rim = rim.map(function (v, i) { return mix(v, goal[i], .12); });
      if (rim.some(function (v, i) { return Math.abs(v - goal[i]) > 2; })) wake();
      var b = windowOf(front);
      liquid({ W: W, H: H, a: front ? site(front - 1) : -1, b: site(front), x: b[0], y: b[1], w: Math.max(1, b[2]), h: Math.max(1, b[3]), r: b[4], open: opened[front],
        zoomA: 1 + .16 * opened[front], dx: drop.x, dy: drop.y, dr: drop.r * intro, wave: wave, time: time, rim: rim });
    } else shots.forEach(function (shot, i) {
      if ((i && opened[i] <= 0) || opened[i + 1] >= 1) { shot.style.visibility = 'hidden'; return; }
      var c = windowOf(i); look(i, c[0], c[1], c[2], c[3], c[4], 1 + .14 * (opened[i + 1] || 0), W, H);
    });

    if (window.Sound) { Sound.reel(site(front), Math.sin(Math.PI * opened[front]), wave, s > .1 && s < end + .1); if (top !== passed) { passed = top; Sound.pass(.35 + wave * .6); } }
    root.classList.toggle('in-reel', s > .62 && s < end + .25); root.dataset.top = shots[site(top)].dataset.top;
    dock.classList.toggle('on', s > .8 && s < end + .1);
    paint(s < end + .1 && (s > .3 || first) ? shots[site(top)].dataset.colour : LEAD);
    var now = site(top);
    if (now !== last) {
      last = now;
      strip.style.transform = 'translateY(' + (labels[0].offsetTop - labels[now].offsetTop) + 'px)';
      names.style.width = labels[now].offsetWidth + 'px';
      dock.href = shots[now].dataset.url;
      dock.setAttribute('aria-label', 'Open ' + labels[now].textContent + ' in a new tab');
    }
  }

  /* Runs only while something is still moving, then rests. */
  function wake() { if (liquid && !running) { running = true; before = 0; requestAnimationFrame(frame); } }
  function frame(t) {
    var dt = before ? Math.min(50, t - before) / 16.7 : 1; before = t;
    idle += dt; var alone = idle > 150, slow = Math.pow(alone && lastS < .02 ? .955 : .84, dt);
    if (lastS > .3) drop.goal = 0;
    else if (alone) {                                        // scrolling draws it into the pill, which then opens
      var k = ease(clamp(lastS / .22)), o = oval.getBoundingClientRect(), b = stage.getBoundingClientRect();
      var mx = Tick.px - b.left - seat.x, my = Tick.py - b.top - seat.y, far = Math.hypot(mx, my) || 1, call = window.Alive && Alive.me.on ? Math.min(far, seat.r * .7) * Math.exp(-Math.pow(far / (seat.r * 3.2), 2)) : 0;     // metal calls to metal
      drop.tx = mix(seat.x + Math.sin(time * .7) * 9 + mx / far * call, o.left - b.left + o.width / 2, k); drop.ty = mix(seat.y + Math.sin(time * .9 + 1) * 13 + my / far * call, o.top - b.top + o.height / 2, k);
      drop.goal = seat.r * (1 - .7 * k);
    }
    var px = drop.x, py = drop.y;
    drop.x += (drop.tx - drop.x) * (1 - slow); drop.y += (drop.ty - drop.y) * (1 - slow); drop.r += (drop.goal - drop.r) * (1 - Math.pow(.9, dt));
    wave = Math.min(1, wave * Math.pow(.955, dt) + Math.hypot(drop.x - px, drop.y - py) * .0012 * (drop.r > 2 ? 1 : 0)); time += .0167 * dt;
    running = lastS < .3 || wave > .012 || Math.abs(drop.goal - drop.r) > .4 || Math.hypot(drop.tx - drop.x, drop.ty - drop.y) > .4;
    draw();
    if (running) requestAnimationFrame(frame); else { wave = 0; draw(); }
  }

  if (liquid) {
    var chase = function (e) {
      if (window.Alive && !Alive.page && !Tick.tired && e.pointerType !== 'touch') return;      // the pointer is a creature of its own now
      var b = stage.getBoundingClientRect(); idle = e.pointerType === 'touch' ? 90 : 0; drop.tx = e.clientX - b.left; drop.ty = e.clientY - b.top;
      if (drop.r < 1) { drop.x = drop.tx; drop.y = drop.ty; }
      drop.goal = lastS < .3 && !e.target.closest('a,button') ? Math.min(120, b.height * .115, b.width * .2) : 0; wake();
    };
    stage.addEventListener('pointermove', chase, { passive: true }); stage.addEventListener('pointerdown', chase, { passive: true });
    stage.addEventListener('pointerleave', function () { idle = 1e3; wake(); });
  }
  if (window.Alive && liquid) Alive.metal(function (add) {
    if (lastS > .3 || !liquid) return; var b = stage.getBoundingClientRect(), o, w, h, x, y; if (drop.r * intro > 8) add(b.left + drop.x, b.top + drop.y, drop.r * intro);
    o = oval.getBoundingClientRect(); h = o.height / 2 - 5; w = o.width / 2 - o.height / 2; x = Tick.px - o.left - o.width / 2; y = Tick.py - o.top - o.height / 2;         // and the nearest place on the rim of the pill
    if (lastS < .04 && intro > .9 && Math.abs(x) < o.width && Math.abs(y) < o.height * 1.6) { var cx = Tick.clamp(x, -w, w), d = Math.hypot(x - cx, y) || 1; add(o.left + o.width / 2 + cx + (x - cx) / d * h, o.top + o.height / 2 + y / d * h, 5); }
  });
  if (liquid) stage.addEventListener('click', function (e) {
    if (lastS > .3 || e.target.closest('a,button')) return;
    var next = 1; while (next < n && !shots[(first + next) % n].querySelector('img').naturalWidth) next++;      // one that has arrived
    first = (first + next) % n; wave = 1; drop.r *= .4; draw(); wake();
  });

  window.addEventListener('scroll', draw, { passive: true });
  window.addEventListener('resize', size);
  window.addEventListener('letters', draw);
  if (document.fonts) document.fonts.ready.then(size);
  size();

  /* After the loader: the window slides open inside the lime pill. */
  function ready() {
    var picture = shots[0].querySelector('img'), done = false;
    var open = function () {
      if (done) return; done = true;
      reel.classList.add('on');
      if (reduce) { intro = 1; draw(); return; }
      wave = 1; wake();
      var t0 = performance.now();
      (function f(now) {
        intro = 1 - Math.pow(1 - clamp((now - t0) / 1100), 4); draw();
        if (intro < 1) requestAnimationFrame(f);
      })(t0);
    };
    setTimeout(function () {
      if (!picture.decode) return open();
      setTimeout(open, 1500);
      picture.decode().then(open, open);
    }, reduce ? 0 : 1300);
  }
  if (root.classList.contains('loaded')) ready(); else window.addEventListener('hero-ready', ready, { once: true });
})();
